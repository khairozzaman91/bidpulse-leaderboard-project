FROM golang:1.23-alpine AS builder

WORKDIR /app
RUN apk add --no-cache git ca-certificates

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /bin/bidpulse-api ./cmd/api

FROM alpine:3.20

WORKDIR /app
RUN apk add --no-cache ca-certificates tzdata && adduser -D -u 10001 appuser

COPY --from=builder /bin/bidpulse-api /app/bidpulse-api
COPY --from=builder /app/migrations /app/migrations

USER appuser
EXPOSE 8080

ENTRYPOINT ["/app/bidpulse-api"]