package handlers_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"

	"mrseed/api/internal/db"
	"mrseed/api/internal/handlers"
	"mrseed/api/internal/middleware"
	"mrseed/api/internal/models"
)

func setupTestServer(t *testing.T) http.Handler {
	t.Helper()
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL not set; skipping PostgreSQL integration test")
	}
	store, err := db.Open(dsn)
	if err != nil {
		t.Fatalf("open postgres: %v", err)
	}
	t.Cleanup(func() { _ = store.Close() })

	pub := &handlers.PublicHandler{Store: store}
	adm := &handlers.AdminHandler{
		Store:         store,
		AdminEmail:    "admin@mrseed.com.ar",
		AdminPassword: "mrseed2026",
		AdminToken:    "test-token",
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", pub.Health)
	mux.HandleFunc("GET /api/banks", pub.ListBanks)
	mux.HandleFunc("GET /api/banks/{slug}", pub.GetBank)
	mux.HandleFunc("GET /api/products", pub.ListProducts)
	mux.HandleFunc("GET /api/products/{slug}", pub.GetProduct)
	mux.HandleFunc("POST /api/orders", pub.CreateOrder)
	mux.HandleFunc("POST /api/admin/login", adm.Login)

	adminMux := http.NewServeMux()
	adminMux.HandleFunc("GET /api/admin/stats", adm.Stats)
	mux.Handle("/api/admin/", middleware.RequireAdmin("test-token")(adminMux))

	return middleware.CORS(mux)
}

func TestEndToEndAPI(t *testing.T) {
	srv := setupTestServer(t)

	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, httptest.NewRequest("GET", "/api/health", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("health expected 200, got %d", rec.Code)
	}

	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, httptest.NewRequest("GET", "/api/banks", nil))
	var banks []models.Bank
	if err := json.Unmarshal(rec.Body.Bytes(), &banks); err != nil {
		t.Fatalf("decode banks: %v", err)
	}
	if len(banks) < 12 {
		t.Fatalf("expected >= 12 seeded banks, got %d", len(banks))
	}

	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, httptest.NewRequest("GET", "/api/products/gorilla-glue-4", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("gg4 expected 200, got %d", rec.Code)
	}
	var detail models.ProductDetailResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &detail); err != nil {
		t.Fatalf("decode gg4: %v", err)
	}
	if detail.Bank == nil || detail.Bank.Slug != "bsf-seeds" {
		t.Fatalf("expected bank bsf-seeds, got %+v", detail.Bank)
	}

	loginBody := []byte(`{"email":"admin@mrseed.com.ar","password":"mrseed2026"}`)
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, httptest.NewRequest("POST", "/api/admin/login", bytes.NewReader(loginBody)))
	if rec.Code != http.StatusOK {
		t.Fatalf("admin login expected 200, got %d", rec.Code)
	}
}
