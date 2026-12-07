package db

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"mrseed/api/internal/models"
)

func boolToInt(b bool) int {
	if b {
		return 1
	}
	return 0
}

func slugify(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	repl := strings.NewReplacer(
		"á", "a", "é", "e", "í", "i", "ó", "o", "ú", "u", "ñ", "n",
		"#", "", "/", "-", ".", "-", ",", "", "'", "", "\"", "",
	)
	s = repl.Replace(s)
	var b strings.Builder
	prevDash := false
	for _, r := range s {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			prevDash = false
		} else if !prevDash {
			b.WriteByte('-')
			prevDash = true
		}
	}
	return strings.Trim(b.String(), "-")
}

// --- Banks CRUD ---

func (s *Store) CreateBank(b *models.Bank) error {
	if b.Slug == "" {
		b.Slug = slugify(b.Name)
	}
	res, err := s.DB.Exec(`
		INSERT INTO banks (name, slug, origin_type, country, inase_registered, logo_url, description, tagline, is_active)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		b.Name, b.Slug, b.OriginType, b.Country, boolToInt(b.InaseRegistered),
		b.LogoURL, b.Description, b.Tagline, boolToInt(b.IsActive),
	)
	if err != nil {
		return err
	}
	b.ID, _ = res.LastInsertId()
	return nil
}

func (s *Store) UpdateBank(b *models.Bank) error {
	if b.Slug == "" {
		b.Slug = slugify(b.Name)
	}
	res, err := s.DB.Exec(`
		UPDATE banks
		SET name = ?, slug = ?, origin_type = ?, country = ?, inase_registered = ?,
		    logo_url = ?, description = ?, tagline = ?, is_active = ?
		WHERE id = ?`,
		b.Name, b.Slug, b.OriginType, b.Country, boolToInt(b.InaseRegistered),
		b.LogoURL, b.Description, b.Tagline, boolToInt(b.IsActive), b.ID,
	)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) DeleteBank(id int64) error {
	res, err := s.DB.Exec(`DELETE FROM banks WHERE id = ?`, id)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

// --- Products CRUD (with variants + tech sheets) ---

func (s *Store) CreateProduct(p *models.Product) error {
	if p.Slug == "" {
		p.Slug = slugify(p.Name)
	}
	tx, err := s.DB.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	if p.GalleryURLs == nil {
		p.GalleryURLs = []string{}
	}
	galJSON, _ := json.Marshal(p.GalleryURLs)

	var bankID any = nil
	if p.BankID != nil && *p.BankID > 0 {
		bankID = *p.BankID
	}

	res, err := tx.Exec(`
		INSERT INTO products (category, subcategory, bank_id, brand, name, slug, main_image_url, gallery_urls, short_description, is_featured)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		p.Category, p.Subcategory, bankID, p.Brand, p.Name, p.Slug, p.MainImageURL, string(galJSON), p.ShortDescription, boolToInt(p.IsFeatured),
	)
	if err != nil {
		return err
	}
	pid, _ := res.LastInsertId()
	p.ID = pid

	if err := upsertVariantsAndSheets(tx, p); err != nil {
		return err
	}
	return tx.Commit()
}

func (s *Store) UpdateProduct(p *models.Product) error {
	if p.Slug == "" {
		p.Slug = slugify(p.Name)
	}
	tx, err := s.DB.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	if p.GalleryURLs == nil {
		p.GalleryURLs = []string{}
	}
	galJSON, _ := json.Marshal(p.GalleryURLs)

	var bankID any = nil
	if p.BankID != nil && *p.BankID > 0 {
		bankID = *p.BankID
	}

	res, err := tx.Exec(`
		UPDATE products
		SET category = ?, subcategory = ?, bank_id = ?, brand = ?, name = ?, slug = ?,
		    main_image_url = ?, gallery_urls = ?, short_description = ?, is_featured = ?
		WHERE id = ?`,
		p.Category, p.Subcategory, bankID, p.Brand, p.Name, p.Slug,
		p.MainImageURL, string(galJSON), p.ShortDescription, boolToInt(p.IsFeatured), p.ID,
	)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return sql.ErrNoRows
	}

	// Replace variants and tech sheets cleanly
	if _, err := tx.Exec(`DELETE FROM product_variants WHERE product_id = ?`, p.ID); err != nil {
		return err
	}
	if _, err := tx.Exec(`DELETE FROM seeds_tech_sheets WHERE product_id = ?`, p.ID); err != nil {
		return err
	}
	if _, err := tx.Exec(`DELETE FROM supplies_tech_sheets WHERE product_id = ?`, p.ID); err != nil {
		return err
	}

	if err := upsertVariantsAndSheets(tx, p); err != nil {
		return err
	}
	return tx.Commit()
}

func upsertVariantsAndSheets(tx *sql.Tx, p *models.Product) error {
	for i := range p.Variants {
		v := &p.Variants[i]
		v.ProductID = p.ID
		if v.PriceCash <= 0 && v.PriceList > 0 {
			v.PriceCash = v.PriceList * 0.8
		}
		res, err := tx.Exec(`
			INSERT INTO product_variants (product_id, sku, presentation, price_list, price_cash, stock)
			VALUES (?, ?, ?, ?, ?, ?)`,
			p.ID, v.SKU, v.Presentation, v.PriceList, v.PriceCash, v.Stock,
		)
		if err != nil {
			return fmt.Errorf("variant %s: %w", v.SKU, err)
		}
		v.ID, _ = res.LastInsertId()
	}

	if p.Category == "semillas" && p.TechSheet != nil {
		st := p.TechSheet
		if st.SeedType == "" {
			st.SeedType = "fotoperiodica"
		}
		if st.GrowDifficulty == "" {
			st.GrowDifficulty = "media"
		}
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
		tJSON, _ := json.Marshal(st.Terpenes)
		fJSON, _ := json.Marshal(st.Flavors)
		eJSON, _ := json.Marshal(st.Effects)
		cJSON, _ := json.Marshal(st.CrossSellTags)
		_, err := tx.Exec(`
			INSERT INTO seeds_tech_sheets (
				product_id, inase_code, lineage, seed_type, sativa_pct, indica_pct,
				thc_min, thc_max, cbd_pct, flowering_weeks, harvest_outdoor_sh,
				yield_indoor, yield_outdoor, height_indoor, height_outdoor,
				terpenes, flavors, effects, grow_difficulty, recommended_pot_l, cross_sell_tags
			) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			p.ID, st.InaseCode, st.Lineage, st.SeedType, st.SativaPct, st.IndicaPct,
			st.THCMin, st.THCMax, st.CBDPct, st.FloweringWeeks, st.HarvestOutdoorSH,
			st.YieldIndoor, st.YieldOutdoor, st.HeightIndoor, st.HeightOutdoor,
			string(tJSON), string(fJSON), string(eJSON), st.GrowDifficulty, st.RecommendedPotL, string(cJSON),
		)
		if err != nil {
			return err
		}
	} else if p.Category != "semillas" && p.SupplySheet != nil {
		sp := p.SupplySheet
		if sp.Stage == "" {
			sp.Stage = "todo_ciclo"
		}
		if sp.Specs == nil {
			sp.Specs = map[string]string{}
		}
		spJSON, _ := json.Marshal(sp.Specs)
		_, err := tx.Exec(`
			INSERT INTO supplies_tech_sheets (product_id, stage, composition, is_organic, specs_json)
			VALUES (?, ?, ?, ?, ?)`,
			p.ID, sp.Stage, sp.Composition, boolToInt(sp.IsOrganic), string(spJSON),
		)
		if err != nil {
			return err
		}
	}
	return nil
}

func (s *Store) DeleteProduct(id int64) error {
	res, err := s.DB.Exec(`DELETE FROM products WHERE id = ?`, id)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) UpdateVariantStockAndPrice(id int64, priceList, priceCash float64, stock int) error {
	res, err := s.DB.Exec(`
		UPDATE product_variants SET price_list = ?, price_cash = ?, stock = ? WHERE id = ?`,
		priceList, priceCash, stock, id,
	)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) ListAllVariants() ([]models.LowStockVariant, error) {
	rows, err := s.DB.Query(`
		SELECT pv.id, p.id, p.name, p.category, pv.sku, pv.presentation, pv.price_list, pv.price_cash, pv.stock
		FROM product_variants pv
		JOIN products p ON p.id = pv.product_id
		ORDER BY pv.stock ASC, p.name ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := []models.LowStockVariant{}
	for rows.Next() {
		var item models.LowStockVariant
		if err := rows.Scan(
			&item.VariantID, &item.ProductID, &item.ProductName, &item.Category,
			&item.SKU, &item.Presentation, &item.PriceList, &item.PriceCash, &item.Stock,
		); err != nil {
			return nil, err
		}
		list = append(list, item)
	}
	return list, rows.Err()
}

// --- Orders ---

var ErrInsufficientStock = errors.New("stock insuficiente")

func (s *Store) CreateOrder(req models.CreateOrderRequest) (*models.Order, error) {
	if len(req.Items) == 0 {
		return nil, errors.New("el carrito está vacío")
	}
	if req.PaymentMethod != "transferencia" && req.PaymentMethod != "tarjeta" {
		req.PaymentMethod = "transferencia"
	}

	tx, err := s.DB.Begin()
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	var subtotalList, totalPaid float64
	items := make([]models.OrderItem, 0, len(req.Items))

	for _, it := range req.Items {
		if it.Quantity <= 0 {
			continue
		}
		var pid int64
		var pname, pres, sku string
		var priceList, priceCash float64
		var stock int
		err := tx.QueryRow(`
			SELECT pv.product_id, p.name, pv.presentation, pv.sku, pv.price_list, pv.price_cash, pv.stock
			FROM product_variants pv
			JOIN products p ON p.id = pv.product_id
			WHERE pv.id = ?`, it.VariantID).Scan(&pid, &pname, &pres, &sku, &priceList, &priceCash, &stock)
		if err != nil {
			return nil, fmt.Errorf("variante %d no encontrada", it.VariantID)
		}
		if stock < it.Quantity {
			return nil, fmt.Errorf("%w para %s (%s): disponible %d", ErrInsufficientStock, pname, pres, stock)
		}

		if _, err := tx.Exec(`UPDATE product_variants SET stock = stock - ? WHERE id = ?`, it.Quantity, it.VariantID); err != nil {
			return nil, err
		}

		unit := priceList
		if req.PaymentMethod == "transferencia" {
			unit = priceCash
		}
		subtotalList += priceList * float64(it.Quantity)
		totalPaid += unit * float64(it.Quantity)

		items = append(items, models.OrderItem{
			ProductID:    pid,
			VariantID:    it.VariantID,
			ProductName:  pname,
			Presentation: pres,
			SKU:          sku,
			Quantity:     it.Quantity,
			UnitPrice:    unit,
		})
	}

	if len(items) == 0 {
		return nil, errors.New("el carrito no tiene artículos válidos")
	}

	discount := subtotalList - totalPaid
	if discount < 0 {
		discount = 0
	}
	orderNum := fmt.Sprintf("MRS-%d-%04d", time.Now().Year(), time.Now().Unix()%10000)

	res, err := tx.Exec(`
		INSERT INTO orders (order_number, customer_name, customer_email, customer_phone, shipping_address, city, province, payment_method, status, subtotal_list, total_paid, discount_amount, notes)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?, ?, ?, ?)`,
		orderNum, req.CustomerName, req.CustomerEmail, req.CustomerPhone,
		req.ShippingAddr, req.City, req.Province, req.PaymentMethod,
		subtotalList, totalPaid, discount, req.Notes,
	)
	if err != nil {
		return nil, err
	}
	oid, _ := res.LastInsertId()

	for i := range items {
		items[i].OrderID = oid
		ires, err := tx.Exec(`
			INSERT INTO order_items (order_id, product_id, variant_id, product_name, presentation, sku, quantity, unit_price)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
			oid, items[i].ProductID, items[i].VariantID, items[i].ProductName,
			items[i].Presentation, items[i].SKU, items[i].Quantity, items[i].UnitPrice,
		)
		if err != nil {
			return nil, err
		}
		items[i].ID, _ = ires.LastInsertId()
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	return &models.Order{
		ID:            oid,
		OrderNumber:   orderNum,
		CustomerName:  req.CustomerName,
		CustomerEmail: req.CustomerEmail,
		CustomerPhone: req.CustomerPhone,
		ShippingAddr:  req.ShippingAddr,
		City:          req.City,
		Province:      req.Province,
		PaymentMethod: req.PaymentMethod,
		Status:        "pendiente",
		SubtotalList:  subtotalList,
		TotalPaid:     totalPaid,
		DiscountAmt:   discount,
		Notes:         req.Notes,
		CreatedAt:     time.Now(),
		Items:         items,
	}, nil
}

func (s *Store) ListOrders() ([]models.Order, error) {
	rows, err := s.DB.Query(`
		SELECT id, order_number, customer_name, customer_email, customer_phone,
		       shipping_address, city, province, payment_method, status,
		       subtotal_list, total_paid, discount_amount, notes, created_at
		FROM orders ORDER BY created_at DESC, id DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	orders := []models.Order{}
	for rows.Next() {
		var o models.Order
		var createdStr string
		if err := rows.Scan(
			&o.ID, &o.OrderNumber, &o.CustomerName, &o.CustomerEmail, &o.CustomerPhone,
			&o.ShippingAddr, &o.City, &o.Province, &o.PaymentMethod, &o.Status,
			&o.SubtotalList, &o.TotalPaid, &o.DiscountAmt, &o.Notes, &createdStr,
		); err != nil {
			return nil, err
		}
		o.CreatedAt, _ = time.Parse("2006-01-02 15:04:05", createdStr)
		if o.CreatedAt.IsZero() {
			o.CreatedAt, _ = time.Parse(time.RFC3339, createdStr)
		}
		o.Items = []models.OrderItem{}
		orders = append(orders, o)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	for i := range orders {
		iRows, err := s.DB.Query(`
			SELECT id, order_id, product_id, variant_id, product_name, presentation, sku, quantity, unit_price
			FROM order_items WHERE order_id = ?`, orders[i].ID)
		if err != nil {
			return nil, err
		}
		for iRows.Next() {
			var it models.OrderItem
			if err := iRows.Scan(&it.ID, &it.OrderID, &it.ProductID, &it.VariantID, &it.ProductName, &it.Presentation, &it.SKU, &it.Quantity, &it.UnitPrice); err != nil {
				_ = iRows.Close()
				return nil, err
			}
			orders[i].Items = append(orders[i].Items, it)
		}
		_ = iRows.Close()
	}
	return orders, nil
}

func (s *Store) UpdateOrderStatus(id int64, status string) error {
	valid := map[string]bool{"pendiente": true, "confirmado": true, "enviado": true, "entregado": true, "cancelado": true}
	if !valid[status] {
		return errors.New("estado inválido")
	}
	res, err := s.DB.Exec(`UPDATE orders SET status = ? WHERE id = ?`, status, id)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) GetAdminStats() (*models.AdminStats, error) {
	var st models.AdminStats
	_ = s.DB.QueryRow(`SELECT COUNT(*) FROM banks`).Scan(&st.TotalBanks)
	_ = s.DB.QueryRow(`SELECT COUNT(*) FROM banks WHERE is_active = 1`).Scan(&st.ActiveBanks)
	_ = s.DB.QueryRow(`SELECT COUNT(*) FROM products`).Scan(&st.TotalProducts)
	_ = s.DB.QueryRow(`SELECT COUNT(*) FROM products WHERE category = 'semillas'`).Scan(&st.TotalSeeds)
	_ = s.DB.QueryRow(`SELECT COUNT(*) FROM products WHERE category != 'semillas'`).Scan(&st.TotalSupplies)
	_ = s.DB.QueryRow(`SELECT COUNT(*) FROM product_variants WHERE stock <= 5`).Scan(&st.LowStockCount)
	_ = s.DB.QueryRow(`SELECT COUNT(*) FROM orders`).Scan(&st.TotalOrders)
	_ = s.DB.QueryRow(`SELECT COUNT(*) FROM orders WHERE status = 'pendiente'`).Scan(&st.PendingOrders)
	_ = s.DB.QueryRow(`SELECT COALESCE(SUM(total_paid), 0) FROM orders WHERE status != 'cancelado'`).Scan(&st.TotalRevenueARS)
	return &st, nil
}
