package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"mrseed/api/internal/db"
	"mrseed/api/internal/handlers"
	"mrseed/api/internal/middleware"
)

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func main() {
	port := envOr("PORT", "8080")
	databaseURL := os.Getenv("DATABASE_URL")
	adminEmail := envOr("ADMIN_EMAIL", "admin@mrseed.com.ar")
	adminPass := envOr("ADMIN_PASSWORD", "mrseed2026")
	adminToken := envOr("ADMIN_TOKEN", "mrseed-admin-dev-token")

	if databaseURL == "" {
		log.Fatal("DATABASE_URL is not set. Set your Supabase PostgreSQL connection string (e.g. postgresql://postgres.[ref]:[pass]@aws-0-...pooler.supabase.com:6543/postgres?sslmode=require)")
	}

	store, err := db.Open(databaseURL)
	if err != nil {
		log.Fatalf("error initializing PostgreSQL database: %v", err)
	}
	defer func() { _ = store.Close() }()

	pub := &handlers.PublicHandler{Store: store}
	adm := &handlers.AdminHandler{
		Store:         store,
		AdminEmail:    adminEmail,
		AdminPassword: adminPass,
		AdminToken:    adminToken,
	}
	storage := &handlers.StorageHandler{
		SupabaseURL:    os.Getenv("SUPABASE_URL"),
		ServiceRoleKey: os.Getenv("SUPABASE_SERVICE_ROLE_KEY"),
		Bucket:         envOr("SUPABASE_STORAGE_BUCKET", "mrseed-media"),
	}

	mux := http.NewServeMux()

	// Public Storefront API
	mux.HandleFunc("GET /api/health", pub.Health)
	mux.HandleFunc("GET /api/banks", pub.ListBanks)
	mux.HandleFunc("GET /api/banks/{slug}", pub.GetBank)
	mux.HandleFunc("GET /api/products", pub.ListProducts)
	mux.HandleFunc("GET /api/products/{slug}", pub.GetProduct)
	mux.HandleFunc("POST /api/orders", pub.CreateOrder)

	// Admin Auth
	mux.HandleFunc("POST /api/admin/login", adm.Login)

	// Protected Admin Routes
	adminMux := http.NewServeMux()
	adminMux.HandleFunc("GET /api/admin/stats", adm.Stats)
	adminMux.HandleFunc("POST /api/admin/seed", adm.SeedCatalog)
	adminMux.HandleFunc("GET /api/admin/storage", storage.List)
	adminMux.HandleFunc("POST /api/admin/storage/upload", storage.Upload)
	adminMux.HandleFunc("DELETE /api/admin/storage", storage.Delete)
	adminMux.HandleFunc("GET /api/admin/banks", adm.ListBanks)
	adminMux.HandleFunc("POST /api/admin/banks", adm.CreateBank)
	adminMux.HandleFunc("PUT /api/admin/banks/{id}", adm.UpdateBank)
	adminMux.HandleFunc("DELETE /api/admin/banks/{id}", adm.DeleteBank)
	adminMux.HandleFunc("GET /api/admin/products", adm.ListProducts)
	adminMux.HandleFunc("GET /api/admin/products/{id}", adm.GetProduct)
	adminMux.HandleFunc("POST /api/admin/products", adm.CreateProduct)
	adminMux.HandleFunc("PUT /api/admin/products/{id}", adm.UpdateProduct)
	adminMux.HandleFunc("DELETE /api/admin/products/{id}", adm.DeleteProduct)
	adminMux.HandleFunc("GET /api/admin/variants", adm.ListVariants)
	adminMux.HandleFunc("PATCH /api/admin/variants/{id}", adm.UpdateVariant)
	adminMux.HandleFunc("GET /api/admin/orders", adm.ListOrders)
	adminMux.HandleFunc("PATCH /api/admin/orders/{id}/status", adm.UpdateOrderStatus)

	mux.Handle("/api/admin/", middleware.RequireAdmin(adminToken)(adminMux))

	handler := middleware.CORS(middleware.Logger(mux))

	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           handler,
		ReadHeaderTimeout: 10 * time.Second,
	}

	log.Printf("MrSeed Go API (PostgreSQL / Supabase) escuchando en http://localhost:%s", port)
	if err := srv.ListenAndServe(); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
