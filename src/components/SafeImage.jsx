import { useState } from "react";

// Shows a plain green block if the photo cannot be loaded (offline, bad link)
export default function SafeImage({ src, alt = "", className = "", ...rest }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <div role="img" aria-label={alt} className={`${className} bg-gradient-to-br from-moss to-jungle`} />;
  }
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} {...rest} />;
}
