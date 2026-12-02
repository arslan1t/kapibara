-- Telegram handle of the customer, optional.
--
-- Payment on confirmation is settled over a messenger here, so the shop needs
-- somewhere to write. Nullable on purpose: every order placed before this
-- column existed has none, and a customer without Telegram is still reachable
-- by the telephone number the form already requires.
ALTER TABLE "orders" ADD COLUMN "customerTelegram" TEXT;
