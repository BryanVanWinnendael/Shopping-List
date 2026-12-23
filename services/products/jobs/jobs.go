package jobs

import (
	"log"
	"shopping-list/products/internal/config"
	"shopping-list/products/services"
	"time"

	"github.com/robfig/cron/v3"
)

func StartJobs(weeklyProductsService *services.WeeklyProductsService) *cron.Cron {
	c := cron.New()
	cronTime := config.Vars.CronTime
	cronTimeReminder := config.Vars.CronTimeReminder

	_, err := c.AddFunc(cronTime, func() {
		if err := weeklyProductsService.AddWeeklyProductsToList(); err != nil {
			log.Printf("adding weekly products failed: %v", err)
		}

		now := time.Now().Unix()
		log.Println("Weekly products added at:", now)
	})

	if err != nil {
		log.Fatalf("failed to schedule weekly products: %v", err)
	}

	_, err = c.AddFunc(cronTimeReminder, func() {
		if err := weeklyProductsService.SendReminder(); err != nil {
			log.Printf("reminder failed: %v", err)
		}

		now := time.Now().Unix()
		log.Println("Reminder checked at:", now)
	})

	if err != nil {
		log.Fatalf("failed to schedule reminder: %v", err)
	}

	c.Start()
	return c
}
