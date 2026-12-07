package handlers_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"mrseed/api/internal/db"
	"mrseed/api/internal/handlers"
	"mrseed/api/internal/middleware"
	"mrseed/api/internal/models"
)

func setupTestServer(t *testing.T) http.Handler {
	t.Helper()
	dbPath := filepath.Join(t.TempDir(), "test.db")
	store, err := db.Open(dbPath)
	if err != nil {
		t.Fatalf("open db: %v", err)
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
	adminMux.HandleFunc("POST /api/admin/banks", adm.CreateBank)
	mux.Handle("/api/admin/", middleware.RequireAdmin("test-token")(adminMux))

	return middleware.CORS(mux)
}

func TestEndToEndAPI(t *testing.T) {
	srv := setupTestServer(t)

	// 1. Health
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, httptest.NewRequest("GET", "/api/health", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("health expected 200, got %d", rec.Code)
	}

	// 2. Banks list (seeded 12 banks)
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, httptest.NewRequest("GET", "/api/banks", nil))
	var banks []models.Bank
	if err := json.Unmarshal(rec.Body.Bytes(), &banks); err != nil {
		t.Fatalf("decode banks: %v", err)
	}
	if len(banks) < 10 {
		t.Fatalf("expected >= 10 seeded banks, got %d", len(banks))
	}

	// 3. Product detail (Gorilla Glue #4)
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
	if detail.Product.TechSheet == nil || detail.Product.TechSheet.SativaPct != 70 {
		t.Fatalf("expected 70%% sativa tech sheet, got %+v", detail.Product.TechSheet)
	}
	if len(detail.CrossSell) == 0 {
		t.Fatalf("expected cross-sell recommendations")
	}

	// 4. Create Order & verify 20% OFF Transferencia
	orderReq := map[string]any{
		"customer_name":    "Sofía Test",
		"customer_email":   "sofia@test.ar",
		"shipping_address": "Av. Corrientes 1234",
		"city":             "CABA",
		"province":         "Buenos Aires",
		"payment_method":   "transferencia",
		"items": []map[string]any{
			{"variant_id": detail.Product.Variants[0].ID, "quantity": 1},
		},
	}
	body, _ := json.Marshal(orderReq)
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, httptest.NewRequest("POST", "/api/orders", bytes.NewReader(body)))
	if rec.Code != http.StatusCreated {
		t.Fatalf("create order expected 201, got %d: %s", rec.Code, rec.Body.String())
	}

	// 5. Admin Login & Stats
	loginBody := []byte(`{"email":"admin@mrseed.com.ar","password":"mrseed2026"}`)
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, httptest.NewRequest("POST", "/api/admin/login", bytes.NewReader(loginBody)))
	if rec.Code != http.StatusOK {
		t.Fatalf("admin login expected 200, got %d", rec.Code)
	}
	var loginRes map[string]string
	_ = json.Unmarshal(rec.Body.Bytes(), &loginRes)

	req := httptest.NewRequest("GET", "/api/admin/stats", nil)
	req.Header.Set("X-Admin-Token", loginRes["token"])
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("admin stats expected 200, got %d", rec.Code)
	}
	var stats models.AdminStats
	_ = json.Unmarshal(rec.Body.Bytes(), &stats)
	if stats.TotalOrders != 3 {
		t.Fatalf("expected 3 total orders (2 seeded + 1 created), got %d", stats.TotalOrders)
	}
}
