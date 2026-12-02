import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Preview credentials stay in the admin query cache, never in products.images.
export function AdminProductImage({ src, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) {
  const file = src?.match(/^\/api\/public\/product-images\/([a-f0-9-]{36}\.webp)$/)?.[1];
  const preview = useQuery({
    queryKey: ["admin-image-preview", file],
    enabled: Boolean(file),
    staleTime: 240_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("product-images").createSignedUrl(file!, 300);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  return <img {...props} src={file ? preview.data : src} />;
}