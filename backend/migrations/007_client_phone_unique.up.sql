ALTER TABLE client
    ADD CONSTRAINT client_phone_unique UNIQUE (phone);