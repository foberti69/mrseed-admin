# Stage 1: Build pure-Go binary (CGO_ENABLED=0 works with modernc.org/sqlite)
FROM golang:1.26-alpine AS builder

WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /mrseed-api ./cmd/server

# Stage 2: Minimal runtime image
FROM alpine:3.21

RUN apk add --no-cache ca-certificates tzdata && \
    adduser -D -u 10001 mrseed && \
    mkdir -p /data && chown mrseed:mrseed /data

WORKDIR /app
COPY --from=builder /mrseed-api /app/mrseed-api

USER mrseed

ENV PORT=8080
ENV DB_PATH=/data/mrseed.db
EXPOSE 8080

CMD ["/app/mrseed-api"]
