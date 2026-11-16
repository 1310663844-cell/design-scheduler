CREATE TABLE owner (id INTEGER PRIMARY KEY CHECK (id = 1), user_id TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE requests (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL, title TEXT NOT NULL, requester TEXT NOT NULL, project TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', date TEXT NOT NULL, slot INTEGER NOT NULL CHECK (slot IN (1,2)), status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','doing','done','cancelled')), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE UNIQUE INDEX active_slot ON requests(date, slot) WHERE status != 'cancelled';
