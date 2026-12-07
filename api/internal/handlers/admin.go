package handlers

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"

	"mrseed/api/internal/db"
	"mrseed/api/internal/models"
)

type AdminHandler struct {
	Store         *db.Store
	AdminEmail    string
	AdminPassword string
	AdminToken    string
}

func (h *AdminHandler) Login(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "JSON inválido")
		return
	}
	if body.Email != h.AdminEmail || body.Password != h.AdminPassword {
		writeErr(w, http.StatusUnauthorized, "Credenciales inválidas")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"token": h.AdminToken,
		"email": h.AdminEmail,
		"name":  "Administrador MrSeed",
	})
}

func (h *AdminHandler) Stats(w http.ResponseWriter, r *http.Request) {
	stats, err := h.Store.GetAdminStats()
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, stats)
}

func (h *AdminHandler) SeedCatalog(w http.ResponseWriter, r *http.Request) {
	added, err := h.Store.SeedArgentinaCatalog()
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "seeded",
		"added":  added,
	})
}

// --- Banks ---

func (h *AdminHandler) ListBanks(w http.ResponseWriter, r *http.Request) {
	banks, err := h.Store.ListBanks(r.URL.Query().Get("origin_type"), false)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, banks)
}

func (h *AdminHandler) CreateBank(w http.ResponseWriter, r *http.Request) {
	var b models.Bank
	if err := json.NewDecoder(r.Body).Decode(&b); err != nil {
		writeErr(w, http.StatusBadRequest, "JSON inválido")
		return
	}
	if b.Name == "" || (b.OriginType != "nacional" && b.OriginType != "importado") {
		writeErr(w, http.StatusBadRequest, "Nombre y origin_type ('nacional' o 'importado') son requeridos")
		return
	}
	if err := h.Store.CreateBank(&b); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, b)
}

func (h *AdminHandler) UpdateBank(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "ID inválido")
		return
	}
	var b models.Bank
	if err := json.NewDecoder(r.Body).Decode(&b); err != nil {
		writeErr(w, http.StatusBadRequest, "JSON inválido")
		return
	}
	b.ID = id
	if err := h.Store.UpdateBank(&b); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeErr(w, http.StatusNotFound, "Banco no encontrado")
			return
		}
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, b)
}

func (h *AdminHandler) DeleteBank(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "ID inválido")
		return
	}
	if err := h.Store.DeleteBank(id); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeErr(w, http.StatusNotFound, "Banco no encontrado")
			return
		}
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

// --- Products ---

func (h *AdminHandler) ListProducts(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	products, err := h.Store.ListProducts(db.ProductFilter{
		Category: q.Get("category"),
		BankSlug: q.Get("bank"),
		Query:    q.Get("q"),
	})
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, products)
}

func (h *AdminHandler) GetProduct(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "ID inválido")
		return
	}
	p, err := h.Store.GetProductByID(id)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	if p == nil {
		writeErr(w, http.StatusNotFound, "Producto no encontrado")
		return
	}
	writeJSON(w, http.StatusOK, p)
}

func (h *AdminHandler) CreateProduct(w http.ResponseWriter, r *http.Request) {
	var p models.Product
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
		writeErr(w, http.StatusBadRequest, "JSON inválido")
		return
	}
	if p.Name == "" || p.Category == "" {
		writeErr(w, http.StatusBadRequest, "Nombre y categoría son requeridos")
		return
	}
	if err := h.Store.CreateProduct(&p); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	created, _ := h.Store.GetProductByID(p.ID)
	writeJSON(w, http.StatusCreated, created)
}

func (h *AdminHandler) UpdateProduct(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "ID inválido")
		return
	}
	var p models.Product
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
		writeErr(w, http.StatusBadRequest, "JSON inválido")
		return
	}
	p.ID = id
	if err := h.Store.UpdateProduct(&p); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeErr(w, http.StatusNotFound, "Producto no encontrado")
			return
		}
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	updated, _ := h.Store.GetProductByID(id)
	writeJSON(w, http.StatusOK, updated)
}

func (h *AdminHandler) DeleteProduct(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "ID inválido")
		return
	}
	if err := h.Store.DeleteProduct(id); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeErr(w, http.StatusNotFound, "Producto no encontrado")
			return
		}
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

// --- Inventory / Variants ---

func (h *AdminHandler) ListVariants(w http.ResponseWriter, r *http.Request) {
	items, err := h.Store.ListAllVariants()
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, items)
}

func (h *AdminHandler) UpdateVariant(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "ID inválido")
		return
	}
	var body struct {
		PriceList float64 `json:"price_list"`
		PriceCash float64 `json:"price_cash"`
		Stock     int     `json:"stock"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "JSON inválido")
		return
	}
	if body.PriceCash <= 0 && body.PriceList > 0 {
		body.PriceCash = body.PriceList * 0.8
	}
	if err := h.Store.UpdateVariantStockAndPrice(id, body.PriceList, body.PriceCash, body.Stock); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeErr(w, http.StatusNotFound, "Variante no encontrada")
			return
		}
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

// --- Orders ---

func (h *AdminHandler) ListOrders(w http.ResponseWriter, r *http.Request) {
	orders, err := h.Store.ListOrders()
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, orders)
}

func (h *AdminHandler) UpdateOrderStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "ID inválido")
		return
	}
	var body struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "JSON inválido")
		return
	}
	if err := h.Store.UpdateOrderStatus(id, body.Status); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeErr(w, http.StatusNotFound, "Pedido no encontrado")
			return
		}
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": body.Status})
}
