-- Run once in the D1 console if your leads table was created before this column existed.
ALTER TABLE leads ADD COLUMN details TEXT;
