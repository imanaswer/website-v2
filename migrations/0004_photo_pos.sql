-- Per-person photo focal point, stored as a CSS object-position value
-- (e.g. "52% 22%"). Empty string means "use the site default".
-- Non-destructive: the uploaded file is never re-encoded or cropped.

alter table faculty     add column if not exists photo_pos text not null default '';
alter table management  add column if not exists photo_pos text not null default '';
