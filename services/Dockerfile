# Used for every service: docker build --build-arg SERVICE=products .
FROM golang:1.27-alpine AS builder
ARG SERVICE

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY shared ./shared
COPY ${SERVICE} ./${SERVICE}

RUN CGO_ENABLED=0 GOOS=linux \
    go build -ldflags="-s -w" -o app ./${SERVICE}/cmd

FROM alpine:3.24

WORKDIR /app
COPY --from=builder /app/app .

# Lets a deploy wait until the service answers.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=1s \
    CMD wget -qO /dev/null "http://127.0.0.1:${PORT:-3000}/health"

CMD ["./app"]
