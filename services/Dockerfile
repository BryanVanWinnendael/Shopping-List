# Used for every service: docker build --build-arg SERVICE=products .
FROM golang:1.25.0-alpine AS builder
ARG SERVICE

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY shared ./shared
COPY ${SERVICE} ./${SERVICE}

RUN CGO_ENABLED=0 GOOS=linux \
    go build -ldflags="-s -w" -o app ./${SERVICE}/cmd

FROM alpine:3.20

WORKDIR /app
COPY --from=builder /app/app .

CMD ["./app"]
