import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PRIVATE_PREFIX } from "@/lib/trip-photos";

export { PRIVATE_PREFIX };

/** Seconds a private image link stays valid; kept short so a revoked client loses it quickly. */
export const IMAGE_LINK_SECONDS = 300;

/** Renders public URLs directly; "private:<path>" images get a short-lived signed URL, renewed before it expires. */
export function PrivateImage({ src, ...rest }: Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> & { src: string }) {
  const isPrivate = src.startsWith(PRIVATE_PREFIX);
  const { data } = useQuery({
    queryKey: ["signed", src],
    enabled: isPrivate,
    staleTime: (IMAGE_LINK_SECONDS - 60) * 1000,
    refetchInterval: (IMAGE_LINK_SECONDS - 60) * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("trip-files").createSignedUrl(src.slice(PRIVATE_PREFIX.length), IMAGE_LINK_SECONDS);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  const url = isPrivate ? data : src;
  if (!url) return <div className={`${rest.className ?? ""} animate-pulse bg-muted`} />;
  return <img src={url} {...rest} />;
}
