import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const studios = sqliteTable("studios", {
  owner: text("owner").primaryKey(),
  revision: integer("revision").notNull(),
  payload: text("payload").notNull(),
});
