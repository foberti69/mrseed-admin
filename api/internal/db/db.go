package db

import (
	"database/sql"
	_ "embed"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"

	"mrseed/api/internal/models"

	_ "modernc.org/sqlite"
)

//go:embed schema.sql
var schemaSQL string

type Store struct {
	DB *sql.DB
}

func Open(dbPath string) (*Store, error) {
	if dir := filepath.Dir(dbPath); dir != "" && dir != "." {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return nil, fmt.Errorf("create db dir: %w", err)
		}
	}

	dsn := fmt.Sprintf("file:%s?_pragma=foreign_keys(1)&_pragma=journal_mode(WAL)", dbPath)
	sqlDB, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("open sqlite: %w", err)
	}
	sqlDB.SetMaxOpenConns(1) // SQLite single-writer safety

	if _, err := sqlDB.Exec(schemaSQL); err != nil {
		_ = sqlDB.Close()
		return nil, fmt.Errorf("apply schema: %w", err)
	}

	s := &Store{DB: sqlDB}
	if err := s.SeedIfEmpty(); err != nil {
		_ = sqlDB.Close()
		return nil, fmt.Errorf("seed database: %w", err)
	}
	return s, nil
}

func (s *Store) Close() error {
	return s.DB.Close()
}

func (s *Store) ListBanks(originType string, onlyActive bool) ([]models.Bank, error) {
	query := `
		SELECT b.id, b.name, b.slug, b.origin_type, b.country, b.inase_registered,
		       b.logo_url, b.description, b.tagline, b.is_active,
		       (SELECT COUNT(*) FROM products p WHERE p.bank_id = b.id) AS product_count
		FROM banks b
		WHERE 1=1`
	var args []any
	if originType != "" {
		query += ` AND b.origin_type = ?`
		args = append(args, originType)
	}
	if onlyActive {
		query += ` AND b.is_active = 1`
	}
	query += ` ORDER BY b.origin_type ASC, b.name ASC`

	rows, err := s.DB.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	banks := []models.Bank{}
	for rows.Next() {
		var b models.Bank
		var inase, active int
		if err := rows.Scan(
			&b.ID, &b.Name, &b.Slug, &b.OriginType, &b.Country, &inase,
			&b.LogoURL, &b.Description, &b.Tagline, &active, &b.ProductCount,
		); err != nil {
			return nil, err
		}
		b.InaseRegistered = inase == 1
		b.IsActive = active == 1
		banks = append(banks, b)
	}
	return banks, rows.Err()
}

func (s *Store) GetBankBySlug(slug string) (*models.Bank, error) {
	var b models.Bank
	var inase, active int
	err := s.DB.QueryRow(`
		SELECT b.id, b.name, b.slug, b.origin_type, b.country, b.inase_registered,
		       b.logo_url, b.description, b.tagline, b.is_active,
		       (SELECT COUNT(*) FROM products p WHERE p.bank_id = b.id) AS product_count
		FROM banks b WHERE b.slug = ?`, slug).Scan(
		&b.ID, &b.Name, &b.Slug, &b.OriginType, &b.Country, &inase,
		&b.LogoURL, &b.Description, &b.Tagline, &active, &b.ProductCount,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	b.InaseRegistered = inase == 1
	b.IsActive = active == 1
	return &b, nil
}

func (s *Store) GetBankByID(id int64) (*models.Bank, error) {
	var b models.Bank
	var inase, active int
	err := s.DB.QueryRow(`
		SELECT b.id, b.name, b.slug, b.origin_type, b.country, b.inase_registered,
		       b.logo_url, b.description, b.tagline, b.is_active,
		       (SELECT COUNT(*) FROM products p WHERE p.bank_id = b.id) AS product_count
		FROM banks b WHERE b.id = ?`, id).Scan(
		&b.ID, &b.Name, &b.Slug, &b.OriginType, &b.Country, &inase,
		&b.LogoURL, &b.Description, &b.Tagline, &active, &b.ProductCount,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	b.InaseRegistered = inase == 1
	b.IsActive = active == 1
	return &b, nil
}

type ProductFilter struct {
	Category   string
	BankSlug   string
	OriginType string
	SeedType   string
	THCFilter  string // "high" (>=25), "mid" (20-25), "cbd" (cbd >= 1)
	Flower     string // "fast" (<8), "standard" (8-10)
	Featured   bool
	Query      string
}

func (s *Store) ListProducts(f ProductFilter) ([]models.Product, error) {
	q := `
		SELECT p.id, p.category, p.subcategory, p.bank_id, COALESCE(b.name, ''), COALESCE(b.slug, ''),
		       p.brand, p.name, p.slug, p.main_image_url, p.gallery_urls, p.short_description, p.is_featured
		FROM products p
		LEFT JOIN banks b ON b.id = p.bank_id
		LEFT JOIN seeds_tech_sheets st ON st.product_id = p.id
		WHERE 1=1`
	var args []any

	if f.Category != "" {
		q += ` AND p.category = ?`
		args = append(args, f.Category)
	}
	if f.BankSlug != "" {
		q += ` AND b.slug = ?`
		args = append(args, f.BankSlug)
	}
	if f.OriginType != "" {
		q += ` AND b.origin_type = ?`
		args = append(args, f.OriginType)
	}
	if f.SeedType != "" {
		q += ` AND st.seed_type = ?`
		args = append(args, f.SeedType)
	}
	switch f.THCFilter {
	case "high":
		q += ` AND st.thc_max >= 25`
	case "mid":
		q += ` AND st.thc_max >= 20 AND st.thc_max < 25`
	case "cbd":
		q += ` AND (st.seed_type = 'cbd' OR st.cbd_pct >= 1.0)`
	}
	switch f.Flower {
	case "fast":
		q += ` AND (st.flowering_weeks LIKE '%6%' OR st.flowering_weeks LIKE '%7%' OR st.seed_type = 'fast')`
	case "standard":
		q += ` AND (st.flowering_weeks LIKE '%8%' OR st.flowering_weeks LIKE '%9%' OR st.flowering_weeks LIKE '%10%')`
	}
	if f.Featured {
		q += ` AND p.is_featured = 1`
	}
	if f.Query != "" {
		like := "%" + f.Query + "%"
		q += ` AND (p.name LIKE ? OR p.brand LIKE ? OR p.subcategory LIKE ? OR p.short_description LIKE ? OR COALESCE(b.name,'') LIKE ? OR COALESCE(st.lineage,'') LIKE ?)`
		args = append(args, like, like, like, like, like, like)
	}
	q += ` ORDER BY p.is_featured DESC, p.id ASC`

	rows, err := s.DB.Query(q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	products := []models.Product{}
	for rows.Next() {
		var p models.Product
		var bankID sql.NullInt64
		var galleryJSON string
		var featured int
		if err := rows.Scan(
			&p.ID, &p.Category, &p.Subcategory, &bankID, &p.BankName, &p.BankSlug,
			&p.Brand, &p.Name, &p.Slug, &p.MainImageURL, &galleryJSON, &p.ShortDescription, &featured,
		); err != nil {
			return nil, err
		}
		if bankID.Valid {
			v := bankID.Int64
			p.BankID = &v
		}
		p.IsFeatured = featured == 1
		_ = json.Unmarshal([]byte(galleryJSON), &p.GalleryURLs)
		if p.GalleryURLs == nil {
			p.GalleryURLs = []string{}
		}
		products = append(products, p)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	for i := range products {
		if err := s.hydrateProduct(&products[i]); err != nil {
			return nil, err
		}
	}
	return products, nil
}

func (s *Store) GetProductBySlug(slug string) (*models.Product, error) {
	var p models.Product
	var bankID sql.NullInt64
	var galleryJSON string
	var featured int
	err := s.DB.QueryRow(`
		SELECT p.id, p.category, p.subcategory, p.bank_id, COALESCE(b.name, ''), COALESCE(b.slug, ''),
		       p.brand, p.name, p.slug, p.main_image_url, p.gallery_urls, p.short_description, p.is_featured
		FROM products p
		LEFT JOIN banks b ON b.id = p.bank_id
		WHERE p.slug = ?`, slug).Scan(
		&p.ID, &p.Category, &p.Subcategory, &bankID, &p.BankName, &p.BankSlug,
		&p.Brand, &p.Name, &p.Slug, &p.MainImageURL, &galleryJSON, &p.ShortDescription, &featured,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	if bankID.Valid {
		v := bankID.Int64
		p.BankID = &v
	}
	p.IsFeatured = featured == 1
	_ = json.Unmarshal([]byte(galleryJSON), &p.GalleryURLs)
	if p.GalleryURLs == nil {
		p.GalleryURLs = []string{}
	}
	if err := s.hydrateProduct(&p); err != nil {
		return nil, err
	}
	return &p, nil
}

func (s *Store) GetProductByID(id int64) (*models.Product, error) {
	var p models.Product
	var bankID sql.NullInt64
	var galleryJSON string
	var featured int
	err := s.DB.QueryRow(`
		SELECT p.id, p.category, p.subcategory, p.bank_id, COALESCE(b.name, ''), COALESCE(b.slug, ''),
		       p.brand, p.name, p.slug, p.main_image_url, p.gallery_urls, p.short_description, p.is_featured
		FROM products p
		LEFT JOIN banks b ON b.id = p.bank_id
		WHERE p.id = ?`, id).Scan(
		&p.ID, &p.Category, &p.Subcategory, &bankID, &p.BankName, &p.BankSlug,
		&p.Brand, &p.Name, &p.Slug, &p.MainImageURL, &galleryJSON, &p.ShortDescription, &featured,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	if bankID.Valid {
		v := bankID.Int64
		p.BankID = &v
	}
	p.IsFeatured = featured == 1
	_ = json.Unmarshal([]byte(galleryJSON), &p.GalleryURLs)
	if p.GalleryURLs == nil {
		p.GalleryURLs = []string{}
	}
	if err := s.hydrateProduct(&p); err != nil {
		return nil, err
	}
	return &p, nil
}

func (s *Store) hydrateProduct(p *models.Product) error {
	// Variants
	vRows, err := s.DB.Query(`
		SELECT id, product_id, sku, presentation, price_list, price_cash, stock
		FROM product_variants WHERE product_id = ? ORDER BY price_list ASC`, p.ID)
	if err != nil {
		return err
	}
	defer vRows.Close()

	p.Variants = []models.ProductVariant{}
	for vRows.Next() {
		var v models.ProductVariant
		if err := vRows.Scan(&v.ID, &v.ProductID, &v.SKU, &v.Presentation, &v.PriceList, &v.PriceCash, &v.Stock); err != nil {
			return err
		}
		p.Variants = append(p.Variants, v)
	}
	if err := vRows.Err(); err != nil {
		return err
	}

	if p.Category == "semillas" {
		var st models.SeedTechSheet
		var terpenesJSON, flavorsJSON, effectsJSON, tagsJSON string
		err := s.DB.QueryRow(`
			SELECT product_id, inase_code, lineage, seed_type, sativa_pct, indica_pct,
			       thc_min, thc_max, cbd_pct, flowering_weeks, harvest_outdoor_sh,
			       yield_indoor, yield_outdoor, height_indoor, height_outdoor,
			       terpenes, flavors, effects, grow_difficulty, recommended_pot_l, cross_sell_tags
			FROM seeds_tech_sheets WHERE product_id = ?`, p.ID).Scan(
			&st.ProductID, &st.InaseCode, &st.Lineage, &st.SeedType, &st.SativaPct, &st.IndicaPct,
			&st.THCMin, &st.THCMax, &st.CBDPct, &st.FloweringWeeks, &st.HarvestOutdoorSH,
			&st.YieldIndoor, &st.YieldOutdoor, &st.HeightIndoor, &st.HeightOutdoor,
			&terpenesJSON, &flavorsJSON, &effectsJSON, &st.GrowDifficulty, &st.RecommendedPotL, &tagsJSON,
		)
		if err == nil {
			_ = json.Unmarshal([]byte(terpenesJSON), &st.Terpenes)
			_ = json.Unmarshal([]byte(flavorsJSON), &st.Flavors)
			_ = json.Unmarshal([]byte(effectsJSON), &st.Effects)
			_ = json.Unmarshal([]byte(tagsJSON), &st.CrossSellTags)
			if st.Terpenes == nil {
				st.Terpenes = []string{}
			}
			if st.Flavors == nil {
				st.Flavors = []string{}
			}
			if st.Effects == nil {
				st.Effects = map[string]int{}
			}
			if st.CrossSellTags == nil {
				st.CrossSellTags = []string{}
			}
			p.TechSheet = &st
		} else if err != sql.ErrNoRows {
			return err
		}
	} else {
		var sp models.SupplyTechSheet
		var isOrganic int
		var specsJSON string
		err := s.DB.QueryRow(`
			SELECT product_id, stage, composition, is_organic, specs_json
			FROM supplies_tech_sheets WHERE product_id = ?`, p.ID).Scan(
			&sp.ProductID, &sp.Stage, &sp.Composition, &isOrganic, &specsJSON,
		)
		if err == nil {
			sp.IsOrganic = isOrganic == 1
			_ = json.Unmarshal([]byte(specsJSON), &sp.Specs)
			if sp.Specs == nil {
				sp.Specs = map[string]string{}
			}
			p.SupplySheet = &sp
		} else if err != sql.ErrNoRows {
			return err
		}
	}
	return nil
}

func (s *Store) GetCrossSellProducts(excludeID int64) ([]models.Product, error) {
	rows, err := s.DB.Query(`
		SELECT p.id, p.category, p.subcategory, p.bank_id, '', '',
		       p.brand, p.name, p.slug, p.main_image_url, p.gallery_urls, p.short_description, p.is_featured
		FROM products p
		WHERE p.category IN ('accesorios', 'sustratos', 'fertilizantes') AND p.id != ?
		ORDER BY p.is_featured DESC, p.id ASC
		LIMIT 3`, excludeID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := []models.Product{}
	for rows.Next() {
		var p models.Product
		var bankID sql.NullInt64
		var galleryJSON string
		var featured int
		if err := rows.Scan(
			&p.ID, &p.Category, &p.Subcategory, &bankID, &p.BankName, &p.BankSlug,
			&p.Brand, &p.Name, &p.Slug, &p.MainImageURL, &galleryJSON, &p.ShortDescription, &featured,
		); err != nil {
			return nil, err
		}
		p.IsFeatured = featured == 1
		_ = json.Unmarshal([]byte(galleryJSON), &p.GalleryURLs)
		items = append(items, p)
	}
	for i := range items {
		_ = s.hydrateProduct(&items[i])
	}
	return items, nil
}
