import type { Database } from "@/integrations/supabase/types";
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type ShippingMethod = Database["public"]["Tables"]["shipping_methods"]["Row"];
export type StoreSettings = Database["public"]["Tables"]["store_settings"]["Row"];
export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type OrderItem = Database["public"]["Tables"]["order_items"]["Row"];
export type CouponRow = Database["public"]["Tables"]["coupons"]["Row"];
