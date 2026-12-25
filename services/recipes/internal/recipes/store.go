package recipes

import (
	"cmp"
	"shopping-list/shared/contracts"
	"shopping-list/shared/database"
	"shopping-list/shared/models"
	"shopping-list/shared/optional"
	"slices"
	"strings"

	"github.com/google/uuid"
	"go.etcd.io/bbolt"
)

type Store struct {
	recipes *database.Bucket[models.Recipe]
	// The same recipes, without the ingredients and instructions.
	summaries *database.Bucket[models.RecipeSummary]
}

func NewStore(db *bbolt.DB, bucket string) *Store {
	return &Store{
		recipes:   database.NewBucket[models.Recipe](db, bucket, "recipe"),
		summaries: database.NewBucket[models.RecipeSummary](db, bucket, "recipe"),
	}
}

func (s *Store) Create(request *contracts.CreateRecipeRequest) (models.Recipe, error) {
	id := uuid.NewString()
	if request.Id != nil && *request.Id != "" {
		id = *request.Id
	}

	recipe := models.Recipe{
		Id:           id,
		User:         request.User,
		Title:        request.Title,
		Public:       request.Public,
		Banner:       optional.Text(request.Banner),
		Ingredients:  cleanIngredients(request.Ingredients),
		Source:       optional.Text(request.Source),
		Instructions: cleanInstructions(request.Instructions),
		Time:         request.Time,
		MealType:     optional.Text(request.MealType),
		Country:      optional.Text(request.Country),
		Persons:      request.Persons,
		IsSaved:      request.IsSaved,
	}
	return recipe, s.recipes.Put(id, recipe)
}

func (s *Store) Get(id string) (models.Recipe, error) {
	return s.recipes.Get(id)
}

// Update only changes what is in the request.
func (s *Store) Update(id string, request *contracts.UpdateRecipeRequest) (models.Recipe, error) {
	return s.recipes.Update(id, func(recipe *models.Recipe) {
		if strings.TrimSpace(request.Title) != "" {
			recipe.Title = request.Title
		}
		if request.Ingredients != nil {
			recipe.Ingredients = cleanIngredients(request.Ingredients)
		}
		if request.Instructions != nil {
			recipe.Instructions = cleanInstructions(request.Instructions)
		}
		recipe.Public = cmp.Or(request.Public, recipe.Public)
		recipe.Time = cmp.Or(request.Time, recipe.Time)
		recipe.Persons = cmp.Or(request.Persons, recipe.Persons)
		recipe.Banner = updateText(recipe.Banner, request.Banner)
		recipe.Source = updateText(recipe.Source, request.Source)
		recipe.Country = updateText(recipe.Country, request.Country)
		recipe.MealType = updateText(recipe.MealType, request.MealType)
	})
}

func (s *Store) Delete(id string) error {
	return s.recipes.Delete(id)
}

// Visible returns the recipes that the user can see: their own first, then the public ones of others.
func (s *Store) Visible(user string, filter models.RecipeFilter) ([]models.RecipeSummary, error) {
	isOwn := func(recipe models.RecipeSummary) bool { return user != "" && recipe.User == user }

	recipes, err := s.summaries.Filter(func(recipe models.RecipeSummary) bool {
		return (isTrue(recipe.Public) || isOwn(recipe)) && matches(recipe, filter)
	})
	slices.SortStableFunc(recipes, func(a, b models.RecipeSummary) int {
		if isOwn(a) != isOwn(b) {
			if isOwn(a) {
				return -1
			}
			return 1
		}
		return cmp.Compare(a.Title, b.Title)
	})
	return recipes, err
}

// OfUser returns all recipes of the user. The app needs them all to add a product to a recipe.
func (s *Store) OfUser(user string) ([]models.RecipeSummary, error) {
	recipes, err := s.summaries.Filter(func(recipe models.RecipeSummary) bool { return recipe.User == user })
	slices.SortStableFunc(recipes, func(a, b models.RecipeSummary) int { return cmp.Compare(a.Title, b.Title) })
	return recipes, err
}

// Countries returns every country that has a recipe.
func (s *Store) Countries() ([]string, error) {
	recipes, err := s.summaries.All()
	countries := []string{}
	for _, recipe := range recipes {
		if recipe.Country != nil && *recipe.Country != "" {
			countries = append(countries, *recipe.Country)
		}
	}
	slices.Sort(countries)
	return slices.Compact(countries), err
}

func matches(recipe models.RecipeSummary, filter models.RecipeFilter) bool {
	switch {
	case !strings.Contains(strings.ToLower(recipe.Title), strings.ToLower(filter.Query)):
		return false
	case filter.Country != nil && (recipe.Country == nil || !strings.EqualFold(strings.TrimSpace(*recipe.Country), *filter.Country)):
		return false
	case filter.MealType != nil && (recipe.MealType == nil || *recipe.MealType != *filter.MealType):
		return false
	case filter.Time != nil && (recipe.Time == nil || *recipe.Time > *filter.Time):
		return false
	// Without public recipes. There is no filter for only the public ones.
	case filter.Public != nil && !*filter.Public && isTrue(recipe.Public):
		return false
	case isTrue(filter.IsSaved) && !isTrue(recipe.IsSaved):
		return false
	default:
		return true
	}
}

// updateText keeps the current text when there is no new one. A blank one clears it.
func updateText[T ~string](current, updated *T) *T {
	if updated == nil {
		return current
	}
	return optional.Text(updated)
}

// cleanIngredients leaves out the empty ones.
func cleanIngredients(ingredients []models.Ingredient) []models.Ingredient {
	cleaned := []models.Ingredient{}
	for _, ingredient := range ingredients {
		ingredient.URL = optional.Text(ingredient.URL)
		ingredient.Product = optional.Text(ingredient.Product)
		if ingredient.URL != nil || ingredient.Product != nil {
			cleaned = append(cleaned, ingredient)
		}
	}
	return cleaned
}

// cleanInstructions leaves out the empty ones.
func cleanInstructions(instructions []string) []string {
	cleaned := []string{}
	for _, instruction := range instructions {
		if instruction = strings.TrimSpace(instruction); instruction != "" {
			cleaned = append(cleaned, instruction)
		}
	}
	return cleaned
}

func isTrue(value *bool) bool {
	return value != nil && *value
}
