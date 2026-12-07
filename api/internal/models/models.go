package models

import "time"

type Bank struct {
	ID              int64  `json:"id"`
	Name            string `json:"name"`
	Slug            string `json:"slug"`
	OriginType      string `json:"origin_type"` // "nacional" | "importado"
	Country         string `json:"country"`
	InaseRegistered bool   `json:"inase_registered"`
	LogoURL         string `json:"logo_url"`
	Description     string `json:"description"`
	Tagline         string `json:"tagline"`
	IsActive        bool   `json:"is_active"`
	ProductCount    int    `json:"product_count,omitempty"`
}

type Product struct {
	ID               int64              `json:"id"`
	Category         string             `json:"category"` // "semillas" | "sustratos" | "fertilizantes" | "accesorios"
	Subcategory      string             `json:"subcategory"`
	BankID           *int64             `json:"bank_id,omitempty"`
	BankName         string             `json:"bank_name,omitempty"`
	BankSlug         string             `json:"bank_slug,omitempty"`
	Brand            string             `json:"brand"`
	Name             string             `json:"name"`
	Slug             string             `json:"slug"`
	MainImageURL     string             `json:"main_image_url"`
	GalleryURLs      []string           `json:"gallery_urls"`
	ShortDescription string             `json:"short_description"`
	IsFeatured       bool               `json:"is_featured"`
	Variants         []ProductVariant   `json:"variants"`
	TechSheet        *SeedTechSheet     `json:"tech_sheet,omitempty"`
	SupplySheet      *SupplyTechSheet   `json:"supply_sheet,omitempty"`
}

type ProductVariant struct {
	ID           int64   `json:"id"`
	ProductID    int64   `json:"product_id"`
	SKU          string  `json:"sku"`
	Presentation string  `json:"presentation"`
	PriceList    float64 `json:"price_list"`
	PriceCash    float64 `json:"price_cash"`
	Stock        int     `json:"stock"`
}

type SeedTechSheet struct {
	ProductID        int64          `json:"product_id,omitempty"`
	InaseCode        string         `json:"inase_code"`
	Lineage          string         `json:"lineage"`
	SeedType         string         `json:"seed_type"` // "fotoperiodica" | "autofloreciente" | "fast" | "regular" | "cbd"
	SativaPct        int            `json:"sativa_pct"`
	IndicaPct        int            `json:"indica_pct"`
	THCMin           float64        `json:"thc_min"`
	THCMax           float64        `json:"thc_max"`
	CBDPct           float64        `json:"cbd_pct"`
	FloweringWeeks   string         `json:"flowering_weeks"`
	HarvestOutdoorSH string         `json:"harvest_outdoor_sh"`
	YieldIndoor      string         `json:"yield_indoor"`
	YieldOutdoor     string         `json:"yield_outdoor"`
	HeightIndoor     string         `json:"height_indoor"`
	HeightOutdoor    string         `json:"height_outdoor"`
	Terpenes         []string       `json:"terpenes"`
	Flavors          []string       `json:"flavors"`
	Effects          map[string]int `json:"effects"`
	GrowDifficulty   string         `json:"grow_difficulty"` // "facil" | "media" | "avanzada"
	RecommendedPotL  int            `json:"recommended_pot_l"`
	CrossSellTags    []string       `json:"cross_sell_tags"`
}

type SupplyTechSheet struct {
	ProductID   int64             `json:"product_id,omitempty"`
	Stage       string            `json:"stage"` // "enraizamiento" | "vegetativo" | "floracion" | "todo_ciclo"
	Composition string            `json:"composition"`
	IsOrganic   bool              `json:"is_organic"`
	Specs       map[string]string `json:"specs_json"`
}

// ProductDetailResponse matches the roadmap JSON structure plus cross-sell recommendations.
type ProductDetailResponse struct {
	Bank      *Bank     `json:"bank,omitempty"`
	Product   Product   `json:"product"`
	CrossSell []Product `json:"cross_sell"`
}

type BankDetailResponse struct {
	Bank     Bank      `json:"bank"`
	Products []Product `json:"products"`
}

type Order struct {
	ID            int64       `json:"id"`
	OrderNumber   string      `json:"order_number"`
	CustomerName  string      `json:"customer_name"`
	CustomerEmail string      `json:"customer_email"`
	CustomerPhone string      `json:"customer_phone"`
	ShippingAddr  string      `json:"shipping_address"`
	City          string      `json:"city"`
	Province      string      `json:"province"`
	PaymentMethod string      `json:"payment_method"` // "transferencia" | "tarjeta"
	Status        string      `json:"status"`         // "pendiente" | "confirmado" | "enviado" | "entregado" | "cancelado"
	SubtotalList  float64     `json:"subtotal_list"`
	TotalPaid     float64     `json:"total_paid"`
	DiscountAmt   float64     `json:"discount_amount"`
	Notes         string      `json:"notes"`
	CreatedAt     time.Time   `json:"created_at"`
	Items         []OrderItem `json:"items"`
}

type OrderItem struct {
	ID           int64   `json:"id"`
	OrderID      int64   `json:"order_id"`
	ProductID    int64   `json:"product_id"`
	VariantID    int64   `json:"variant_id"`
	ProductName  string  `json:"product_name"`
	Presentation string  `json:"presentation"`
	SKU          string  `json:"sku"`
	Quantity     int     `json:"quantity"`
	UnitPrice    float64 `json:"unit_price"`
}

type CreateOrderRequest struct {
	CustomerName  string `json:"customer_name"`
	CustomerEmail string `json:"customer_email"`
	CustomerPhone string `json:"customer_phone"`
	ShippingAddr  string `json:"shipping_address"`
	City          string `json:"city"`
	Province      string `json:"province"`
	PaymentMethod string `json:"payment_method"`
	Notes         string `json:"notes"`
	Items         []struct {
		VariantID int64 `json:"variant_id"`
		Quantity  int   `json:"quantity"`
	} `json:"items"`
}

type AdminStats struct {
	TotalBanks      int     `json:"total_banks"`
	ActiveBanks     int     `json:"active_banks"`
	TotalProducts   int     `json:"total_products"`
	TotalSeeds      int     `json:"total_seeds"`
	TotalSupplies   int     `json:"total_supplies"`
	LowStockCount   int     `json:"low_stock_count"`
	TotalOrders     int     `json:"total_orders"`
	PendingOrders   int     `json:"pending_orders"`
	TotalRevenueARS float64 `json:"total_revenue_ars"`
}

type LowStockVariant struct {
	VariantID    int64   `json:"variant_id"`
	ProductID    int64   `json:"product_id"`
	ProductName  string  `json:"product_name"`
	Category     string  `json:"category"`
	SKU          string  `json:"sku"`
	Presentation string  `json:"presentation"`
	PriceList    float64 `json:"price_list"`
	PriceCash    float64 `json:"price_cash"`
	Stock        int     `json:"stock"`
}
