-- No classification is inferred for historical or existing operational rows.
alter table outings add column category text check(category in('voluntariado','curso'));
