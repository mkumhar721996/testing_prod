create table if not exists cart_items (
  customer_id text not null,
  menu_item_id text not null,
  quantity integer not null check (quantity between 1 and 99),
  unit_price_pence integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (customer_id, menu_item_id)
);
