import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const PRIVATE_PREFIX = "private:";

/** Renders public URLs directly; "private:<path>" images get a short-lived signed URL. */
export function PrivateImage({ src, ...rest }: Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> & { src: string }) {
  const isPrivate = src.startsWith(PRIVATE_PREFIX);
  const { data } = useQuery({
    queryKey: ["signed", src],
    enabled: isPrivate,
    staleTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("trip-files").createSignedUrl(src.slice(PRIVATE_PREFIX.length), 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  const url = isPrivate ? data : src;
  if (!url) return <div className={`${rest.className ?? ""} animate-pulse bg-muted`} />;
  return <img src={url} {...rest} />;
}
