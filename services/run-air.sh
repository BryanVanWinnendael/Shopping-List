#!/usr/bin/env bash

for service in api-gateway logs notifications products recipes storage; do
  echo "Starting $service..."
  (cd "$service" && air -c ../.air.toml) &
done

echo "All services started in this terminal."
wait
