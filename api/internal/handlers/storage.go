package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"path/filepath"
	"strings"
	"time"
)

type StorageHandler struct {
	SupabaseURL    string
	ServiceRoleKey string
	Bucket         string
}

type StorageItem struct {
	Name      string `json:"name"`
	Path      string `json:"path"`
	URL       string `json:"url"`
	Size      int64  `json:"size"`
	MimeType  string `json:"mime_type"`
	UpdatedAt string `json:"updated_at"`
}

func (h *StorageHandler) isConfigured() bool {
	return strings.TrimSpace(h.SupabaseURL) != "" && strings.TrimSpace(h.ServiceRoleKey) != ""
}

func (h *StorageHandler) baseURL() string {
	return strings.TrimRight(strings.TrimSpace(h.SupabaseURL), "/")
}

func (h *StorageHandler) publicURL(objectPath string) string {
	return fmt.Sprintf("%s/storage/v1/object/public/%s/%s", h.baseURL(), h.Bucket, strings.TrimLeft(objectPath, "/"))
}

func (h *StorageHandler) ensureBucket() {
	body, _ := json.Marshal(map[string]any{
		"id":     h.Bucket,
		"name":   h.Bucket,
		"public": true,
	})
	req, err := http.NewRequest(http.MethodPost, h.baseURL()+"/storage/v1/bucket", bytes.NewReader(body))
	if err != nil {
		return
	}
	req.Header.Set("Authorization", "Bearer "+h.ServiceRoleKey)
	req.Header.Set("apikey", h.ServiceRoleKey)
	req.Header.Set("Content-Type", "application/json")
	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err == nil {
		_ = resp.Body.Close()
	}
}

func (h *StorageHandler) listPrefix(prefix string) ([]StorageItem, error) {
	payload, _ := json.Marshal(map[string]any{
		"prefix": prefix,
		"limit":  200,
		"offset": 0,
		"sortBy": map[string]string{"column": "updated_at", "order": "desc"},
	})
	endpoint := fmt.Sprintf("%s/storage/v1/object/list/%s", h.baseURL(), h.Bucket)
	req, err := http.NewRequest(http.MethodPost, endpoint, bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+h.ServiceRoleKey)
	req.Header.Set("apikey", h.ServiceRoleKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("supabase storage error (%d): %s", resp.StatusCode, string(b))
	}

	var raw []struct {
		Name      string `json:"name"`
		ID        string `json:"id"`
		UpdatedAt string `json:"updated_at"`
		Metadata  struct {
			Size     int64  `json:"size"`
			MimeType string `json:"mimetype"`
		} `json:"metadata"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil {
		return nil, err
	}

	items := []StorageItem{}
	for _, r := range raw {
		// Skip folder placeholders (folders have empty id)
		if r.ID == "" || strings.HasPrefix(r.Name, ".emptyFolder") {
			continue
		}
		fullPath := r.Name
		if prefix != "" {
			fullPath = strings.TrimRight(prefix, "/") + "/" + r.Name
		}
		items = append(items, StorageItem{
			Name:      r.Name,
			Path:      fullPath,
			URL:       h.publicURL(fullPath),
			Size:      r.Metadata.Size,
			MimeType:  r.Metadata.MimeType,
			UpdatedAt: r.UpdatedAt,
		})
	}
	return items, nil
}

func (h *StorageHandler) List(w http.ResponseWriter, r *http.Request) {
	if !h.isConfigured() {
		writeJSON(w, http.StatusOK, map[string]any{
			"configured": false,
			"bucket":     h.Bucket,
			"items":      []StorageItem{},
		})
		return
	}

	h.ensureBucket()
	folder := strings.TrimSpace(r.URL.Query().Get("folder"))
	var all []StorageItem
	if folder != "" && folder != "all" {
		items, err := h.listPrefix(folder)
		if err != nil {
			writeErr(w, http.StatusBadGateway, err.Error())
			return
		}
		all = items
	} else {
		for _, pfx := range []string{"", "products", "banks"} {
			items, err := h.listPrefix(pfx)
			if err == nil {
				all = append(all, items...)
			}
		}
		if all == nil {
			all = []StorageItem{}
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"configured": true,
		"bucket":     h.Bucket,
		"items":      all,
	})
}

func (h *StorageHandler) Upload(w http.ResponseWriter, r *http.Request) {
	if !h.isConfigured() {
		writeErr(w, http.StatusServiceUnavailable, "Supabase Storage no configurado. Definí SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el servidor.")
		return
	}

	if err := r.ParseMultipartForm(12 << 20); err != nil { // 12 MB
		writeErr(w, http.StatusBadRequest, "Archivo inválido o demasiado grande (máx 10 MB)")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		writeErr(w, http.StatusBadRequest, "Falta el campo 'file'")
		return
	}
	defer file.Close()

	ext := strings.ToLower(filepath.Ext(header.Filename))
	allowedExt := map[string]string{
		".jpg":  "image/jpeg",
		".jpeg": "image/jpeg",
		".png":  "image/png",
		".webp": "image/webp",
		".gif":  "image/gif",
		".avif": "image/avif",
		".svg":  "image/svg+xml",
	}
	contentType, ok := allowedExt[ext]
	if !ok {
		writeErr(w, http.StatusBadRequest, "Formato no permitido. Usá .jpg, .jpeg, .png, .webp, .gif o .avif")
		return
	}

	data, err := io.ReadAll(io.LimitReader(file, 10<<20))
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "Error leyendo archivo")
		return
	}

	folder := strings.TrimSpace(r.FormValue("folder"))
	if folder != "banks" && folder != "products" {
		folder = "products"
	}

	base := strings.TrimSuffix(header.Filename, filepath.Ext(header.Filename))
	var clean strings.Builder
	for _, ch := range strings.ToLower(base) {
		if (ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch == '-' || ch == '_' {
			clean.WriteRune(ch)
		} else {
			clean.WriteByte('-')
		}
	}
	safeName := strings.Trim(clean.String(), "-")
	if safeName == "" {
		safeName = "image"
	}
	objectPath := fmt.Sprintf("%s/%d-%s%s", folder, time.Now().UnixMilli(), safeName, ext)

	h.ensureBucket()

	uploadURL := fmt.Sprintf("%s/storage/v1/object/%s/%s", h.baseURL(), h.Bucket, objectPath)
	req, err := http.NewRequest(http.MethodPost, uploadURL, bytes.NewReader(data))
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	req.Header.Set("Authorization", "Bearer "+h.ServiceRoleKey)
	req.Header.Set("apikey", h.ServiceRoleKey)
	req.Header.Set("Content-Type", contentType)
	req.Header.Set("x-upsert", "true")

	client := &http.Client{Timeout: 30 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		writeErr(w, http.StatusBadGateway, "Error subiendo a Supabase Storage: "+err.Error())
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		writeErr(w, http.StatusBadGateway, fmt.Sprintf("Supabase Storage rechazó el archivo (%d): %s", resp.StatusCode, string(b)))
		return
	}

	writeJSON(w, http.StatusCreated, StorageItem{
		Name:      filepath.Base(objectPath),
		Path:      objectPath,
		URL:       h.publicURL(objectPath),
		Size:      int64(len(data)),
		MimeType:  contentType,
		UpdatedAt: time.Now().UTC().Format(time.RFC3339),
	})
}

func (h *StorageHandler) Delete(w http.ResponseWriter, r *http.Request) {
	if !h.isConfigured() {
		writeErr(w, http.StatusServiceUnavailable, "Supabase Storage no configurado")
		return
	}
	var body struct {
		Path string `json:"path"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil || strings.TrimSpace(body.Path) == "" {
		writeErr(w, http.StatusBadRequest, "Falta el campo 'path'")
		return
	}

	payload, _ := json.Marshal(map[string]any{
		"prefixes": []string{strings.TrimLeft(body.Path, "/")},
	})
	endpoint := fmt.Sprintf("%s/storage/v1/object/%s", h.baseURL(), h.Bucket)
	req, err := http.NewRequest(http.MethodDelete, endpoint, bytes.NewReader(payload))
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err.Error())
		return
	}
	req.Header.Set("Authorization", "Bearer "+h.ServiceRoleKey)
	req.Header.Set("apikey", h.ServiceRoleKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		writeErr(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		writeErr(w, http.StatusBadGateway, fmt.Sprintf("Error eliminando (%d): %s", resp.StatusCode, string(b)))
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}
