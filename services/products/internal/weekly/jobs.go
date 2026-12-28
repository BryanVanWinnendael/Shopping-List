package weekly

import (
	"context"
	"fmt"
	"log"
	"shopping-list/shared/models"
	"time"

	"github.com/google/uuid"
	"github.com/robfig/cron/v3"
)

// List is the shopping list.
type List interface {
	Add(ctx context.Context, product ListProduct) error
	All(ctx context.Context) (map[string]ListProduct, error)
}

// Jobs is what happens on a schedule.
type Jobs struct {
	Products *Products
	List     List
	Notifier *Notifier
	Location *time.Location
}

// MustSchedule runs the jobs at the times of the cron expressions in that time zone, for as long as the service runs.
func (j Jobs) MustSchedule(zone, addTime, reminderTime string) {
	location, err := time.LoadLocation(zone)
	if err != nil {
		log.Fatalf("Failed to schedule: %v", err)
	}
	j.Location = location
	schedule := cron.New(cron.WithLocation(location))
	add := func(name, when string, job func(context.Context) error) {
		_, err := schedule.AddFunc(when, func() {
			if err := job(context.Background()); err != nil {
				log.Printf("Failed to %s: %v", name, err)
				return
			}
			log.Printf("Done: %s", name)
		})
		if err != nil {
			log.Fatalf("Failed to schedule %s: %v", name, err)
		}
	}

	add("add the weekly products", addTime, j.addToList)
	add("send the reminder", reminderTime, j.remind)
	schedule.Start()
}

// retryAfter is how long to wait before trying again to add a product. Firebase can be gone for a moment.
var retryAfter = []time.Duration{10 * time.Second, time.Minute, 5 * time.Minute}

// addToList adds all weekly products to the shopping list, and tells the users whose products are on it.
func (j Jobs) addToList(ctx context.Context) error {
	products, err := j.Products.All()
	if err != nil {
		return err
	}

	var failed error
	users := map[string]bool{}
	for _, product := range products {
		err := j.add(ctx, ListProduct{
			Id:       uuid.NewString(),
			Name:     product.Product,
			Type:     "text",
			User:     product.User,
			Date:     time.Now().UnixMilli(),
			Category: product.Category,
		})
		if err != nil {
			log.Printf("Failed to add %s to the list: %v", product.Product, err)
			failed = err
			continue
		}
		users[product.User] = true
	}

	for user := range users {
		if err := j.Notifier.Push(ctx, models.NotificationTimed, user, ""); err != nil {
			log.Printf("Failed to notify %s: %v", user, err)
		}
	}
	return failed
}

// add tries a few times. The product keeps its ID, so it can't get on the list twice.
func (j Jobs) add(ctx context.Context, product ListProduct) error {
	err := j.List.Add(ctx, product)
	for _, wait := range retryAfter {
		if err == nil {
			break
		}
		time.Sleep(wait)
		err = j.List.Add(ctx, product)
	}
	return err
}

// remind tells everyone how many products have been on the list since yesterday afternoon.
func (j Jobs) remind(ctx context.Context) error {
	products, err := j.List.All(ctx)
	if err != nil {
		return err
	}

	now := time.Now().In(j.Location)
	yesterday := time.Date(now.Year(), now.Month(), now.Day()-1, 14, 0, 0, 0, now.Location()).UnixMilli()
	count := 0
	for _, product := range products {
		if product.Date <= yesterday {
			count++
		}
	}

	switch count {
	case 0:
		return nil
	case 1:
		return j.Notifier.Push(ctx, models.NotificationTimed, "All",
			"You have 1 product in your shopping list. Don't forget to check it out!")
	default:
		return j.Notifier.Push(ctx, models.NotificationTimed, "All",
			fmt.Sprintf("You have %d products in your shopping list. Don't forget to check them out!", count))
	}
}
