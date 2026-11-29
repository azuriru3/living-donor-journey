CREATE TABLE reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT UNIQUE, created_at TEXT NOT NULL, content_version TEXT, lang TEXT, name TEXT NOT NULL, role TEXT NOT NULL, role_other TEXT, hospital TEXT NOT NULL, reg_no TEXT, email TEXT NOT NULL, consent_contact INTEGER NOT NULL DEFAULT 0, consent_name INTEGER NOT NULL DEFAULT 0, general TEXT, ip_hash TEXT, status TEXT NOT NULL DEFAULT 'pending', verified_at TEXT, admin_note TEXT, endorse TEXT, scope TEXT);
CREATE TABLE review_items (review_id INTEGER NOT NULL REFERENCES reviews(id), claim_id TEXT NOT NULL, claim_no INTEGER, claim_text TEXT, mark TEXT, note TEXT, suggestion TEXT);
CREATE TABLE stage_ratings (review_id INTEGER NOT NULL REFERENCES reviews(id), stage TEXT NOT NULL, rating INTEGER NOT NULL);
CREATE INDEX idx_items_claim ON review_items(claim_id);
CREATE INDEX idx_reviews_ip ON reviews(ip_hash, created_at);
