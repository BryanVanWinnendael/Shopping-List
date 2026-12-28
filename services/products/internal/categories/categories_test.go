package categories

import (
	"net/http"
	"os"
	"path/filepath"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/testkit"
	"testing"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const known = `product,category
halfvolle melk,dairy
volle melk,dairy
kaas, dairy
appel,fruit/vegetables
rode appel,fruit/vegetables
nothing,
`

const shop = `PID,Name,Brand,Category,Image
1,Gruyère kaasblokje,Merk,dairy,a.jpg
2,Pompoenpitten,Merk,fruit/vegetables,b.jpg
3,Capsules,Merk,16 capsules,c.jpg
`

func setup(t *testing.T, csv string) (testkit.API, *Model) {
	dir := t.TempDir()
	path, catalog := filepath.Join(dir, "categories.csv"), filepath.Join(dir, "products.csv")
	require.NoError(t, os.WriteFile(path, []byte(csv), 0600))
	require.NoError(t, os.WriteFile(catalog, []byte(shop), 0600))
	model, err := LoadModel(path, catalog)
	require.NoError(t, err)
	return testkit.NewAPI(func(routes *echo.Group) { Register(routes, model) }), model
}

func train(t *testing.T, api testkit.API) contracts.TrainModelResponse {
	return testkit.OK[contracts.TrainModelResponse](t, api, http.MethodPost, "/train", "")
}

func TestPredict(t *testing.T) {
	_, model := setup(t, known)
	for product, category := range map[string]models.Category{
		"melk":         "dairy",
		"Volle Melk.":  "dairy",
		"appel":        "fruit/vegetables",
		"groene appel": "fruit/vegetables",
		"appelsap":     "fruit/vegetables",
		"gruyère":      "dairy",
		"pompoen":      "fruit/vegetables",
	} {
		assert.Equal(t, category, model.Predict(product), product)
	}

	t.Run("Given a large category without the word, Then the known word decides", func(t *testing.T) {
		csv := "product,category\nmelk,dairy\n"
		for _, word := range []string{"a", "b", "c", "d", "e", "f", "g", "h", "i", "j"} {
			csv += word + ",remaining\n"
		}
		_, model := setup(t, csv)
		assert.Equal(t, models.CategoryDairy, model.Predict("melk"))
	})
}

func TestCreateAndTrain(t *testing.T) {
	api, model := setup(t, known)
	// Of a product that it doesn't know, like "kaas", the model has to guess.
	assert.Equal(t, contracts.TrainModelResponse{Model: "NaiveBayes", Accuracy: 1}, train(t, api))

	api.Check(t, "Given a new product, Then it is saved", http.MethodPost, "/", `{"product":" soja, naturel ","category":" drinks "}`, 200, `{"product":"soja, naturel","category":"drinks"}`)
	api.Check(t, "And it is known right away", http.MethodGet, "/predict?product=Soja+naturel", "", 200, `{"product":"Soja naturel","category":"drinks"}`)
	api.Check(t, "Given a correction, Then the last one counts", http.MethodPost, "/", `{"product":"kaas","category":"fridge"}`, 200, `{"product":"kaas","category":"fridge"}`)
	assert.Equal(t, models.Category("fridge"), model.Predict("Kaas"))
	assert.Equal(t, 6*knownWeight+2, model.bayes.total, "every product should count once, also after a correction")

	train(t, api)
	assert.Equal(t, models.Category("fridge"), model.Predict("Kaas"), "it is still known after another start")
	assert.Equal(t, 6*knownWeight+2, model.bayes.total)
}

func TestFiles(t *testing.T) {
	_, model := setup(t, known)

	t.Run("Given no products of the shop, Then it still works", func(t *testing.T) {
		model, err := LoadModel(model.knownPath, "missing.csv")
		require.NoError(t, err)
		assert.Equal(t, models.CategoryDairy, model.Predict("melk"))
	})

	t.Run("Given files that can't be read, Then return an error", func(t *testing.T) {
		_, err := LoadModel("missing.csv", model.catalogPath)
		assert.Error(t, err)
		_, err = LoadModel(model.knownPath, t.TempDir())
		assert.Error(t, err)
	})
}

func TestErrors(t *testing.T) {
	api, model := setup(t, known)
	api.Check(t, "Given no product, When predicting, Then 400", http.MethodGet, "/predict?product=%20", "", 400, `{"error":"missing query parameter ?product=","code":"invalid_request"}`)
	api.Check(t, "Given an invalid body, Then 400", http.MethodPost, "/", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
	api.Check(t, "Given no category, Then 400", http.MethodPost, "/", `{"product":"melk"}`, 400, `{"error":"both 'product' and 'category' are required","code":"invalid_request"}`)

	require.NoError(t, os.WriteFile(model.knownPath, []byte("product,category\n"), 0600))
	api.Check(t, "Given no known products, When training, Then return an error", http.MethodPost, "/train", "", 500, `{"error":"error training model: csv must have header + data","code":"internal"}`)
	require.NoError(t, os.WriteFile(model.knownPath, []byte("a,b\nc\n"), 0600))
	assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodPost, "/train", "").Code)

	require.NoError(t, os.Remove(model.knownPath))
	require.NoError(t, os.Mkdir(model.knownPath, 0700))
	assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodPost, "/", `{"product":"a","category":"b"}`).Code)
}
