-- Support storing uploaded profile avatar data URLs cleanly across shared DB instances (V5)

ALTER TABLE users
    ALTER COLUMN avatar_url TYPE TEXT;
