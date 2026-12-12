CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX "products_active_created_at_idx" ON "products" USING btree ("created_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "products"."status" = 'ACTIVE';--> statement-breakpoint
CREATE INDEX "products_active_price_id_idx" ON "products" USING btree ("price_cents","id") WHERE "products"."status" = 'ACTIVE';--> statement-breakpoint
CREATE INDEX "products_active_brand_lower_idx" ON "products" USING btree (lower("brand")) WHERE "products"."status" = 'ACTIVE';--> statement-breakpoint
CREATE INDEX "products_active_brand_trgm_idx" ON "products" USING gin (lower("brand") gin_trgm_ops) WHERE "products"."status" = 'ACTIVE';--> statement-breakpoint
CREATE INDEX "products_active_model_trgm_idx" ON "products" USING gin (lower("model") gin_trgm_ops) WHERE "products"."status" = 'ACTIVE';