-- Agregar API key de ekuatia a fiscal_config
ALTER TABLE fiscal_config
  ADD COLUMN IF NOT EXISTS ekuatia_api_key TEXT;

-- Agregar campos de factura electrónica a tickets
ALTER TABLE tickets
  ADD COLUMN IF NOT EXISTS invoice_number    TEXT,
  ADD COLUMN IF NOT EXISTS invoice_cdc       TEXT,
  ADD COLUMN IF NOT EXISTS invoice_status    TEXT DEFAULT 'none'
    CHECK (invoice_status IN ('none', 'pending', 'approved', 'rejected', 'error')),
  ADD COLUMN IF NOT EXISTS invoice_error     TEXT,
  ADD COLUMN IF NOT EXISTS invoice_receptor_ruc  TEXT,
  ADD COLUMN IF NOT EXISTS invoice_receptor_name TEXT;
