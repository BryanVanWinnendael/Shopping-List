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

func setup(t *testing.T, csv string) (testkit.API, *Model) {
	dir := t.TempDir()
	path := filepath.Join(dir, "categories.csv")
	require.NoError(t, os.WriteFile(path, []byte(csv), 0600))
	model, err := LoadModel(path, filepath.Join(dir, "model.pkl"))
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
	assert.Equal(t, contracts.TrainModelResponse{Model: "NaiveBayes", Accuracy: 1}, train(t, api))

	api.Check(t, "Given a new product, Then it is saved", http.MethodPost, "/", `{"product":" soja, naturel ","category":" drinks "}`, 200, `{"product":"soja, naturel","category":"drinks"}`)
	api.Check(t, "Given it is not trained yet, Then it is not predicted", http.MethodGet, "/predict?product=soja", "", 200, `{"product":"soja","category":"dairy"}`)
	api.Check(t, "When trained again, Then it is", http.MethodPost, "/train", "", 200, `{"model":"NaiveBayes","accuracy":1}`)
	api.Check(t, "And it is predicted", http.MethodGet, "/predict?product=soja", "", 200, `{"product":"soja","category":"drinks"}`)
	assert.Equal(t, 6, model.bayes.TotalDocs, "every product should count once, also after another training")
}

func TestModelFile(t *testing.T) {
	_, model := setup(t, known)

	t.Run("Given a saved model, Then it is used without training", func(t *testing.T) {
		loaded, err := LoadModel("missing.csv", model.path)
		require.NoError(t, err)
		assert.Equal(t, model.bayes, loaded.bayes)
	})

	t.Run("Given files that can't be read, Then return an error", func(t *testing.T) {
		dir := t.TempDir()
		_, err := LoadModel(filepath.Join(dir, "missing.csv"), filepath.Join(dir, "missing.pkl"))
		assert.Error(t, err)
		_, err = LoadModel(model.productsPath, model.productsPath)
		assert.Error(t, err)
		_, err = LoadModel(model.productsPath, dir)
		assert.Error(t, err)
	})
}

func TestErrors(t *testing.T) {
	api, model := setup(t, known)
	api.Check(t, "Given no product, When predicting, Then 400", http.MethodGet, "/predict?product=%20", "", 400, `{"error":"missing query parameter ?product=","code":"invalid_request"}`)
	api.Check(t, "Given an invalid body, Then 400", http.MethodPost, "/", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
	api.Check(t, "Given no category, Then 400", http.MethodPost, "/", `{"product":"melk"}`, 400, `{"error":"both 'product' and 'category' are required","code":"invalid_request"}`)

	require.NoError(t, os.WriteFile(model.productsPath, []byte("product,category\n"), 0600))
	api.Check(t, "Given no known products, When training, Then return an error", http.MethodPost, "/train", "", 500, `{"error":"error training model: csv must have header + data","code":"internal"}`)
	require.NoError(t, os.WriteFile(model.productsPath, []byte("a,b\nc\n"), 0600))
	assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodPost, "/train", "").Code)

	require.NoError(t, os.Remove(model.productsPath))
	require.NoError(t, os.Mkdir(model.productsPath, 0700))
	assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodPost, "/", `{"product":"a","category":"b"}`).Code)
}
