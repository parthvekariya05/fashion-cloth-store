import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ImagePlus, Link2, Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadImage } from '../../api/adminApi';
import { getErrorMessage } from '../../api/client';
import Button from '../ui/Button';
import ProductImage from '../ui/ProductImage';
import { fieldClasses } from '../ui/fieldClasses';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 5;

// Upload pictures (needs Cloudinary on the backend) or add them by link. The first picture is the main one.
export default function ImageUploader({ images, onChange, max = 8, label = 'Pictures' }) {
  const [uploading, setUploading] = useState(0);
  const [link, setLink] = useState('');
  const [linkError, setLinkError] = useState('');
  const fileRef = useRef(null);
  // always holds the newest list, so several uploads in a row do not overwrite each other
  const latest = useRef(images);
  useEffect(() => {
    latest.current = images;
  });

  const room = max - images.length - uploading;

  const push = (image) => {
    latest.current = [...latest.current, image];
    onChange(latest.current);
  };

  const onFiles = async (event) => {
    const files = [...event.target.files].slice(0, Math.max(room, 0));
    event.target.value = '';
    for (const file of files) {
      if (!TYPES.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG or WebP pictures are allowed`);
        continue;
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        toast.error(`${file.name} is bigger than ${MAX_MB} MB`);
        continue;
      }
      setUploading((n) => n + 1);
      try {
        push(await uploadImage(file));
      } catch (error) {
        toast.error(getErrorMessage(error));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const addLink = () => {
    const url = link.trim();
    if (!url) return;
    if (!url.startsWith('https://') || url.length > 500) {
      setLinkError('The link must start with https://');
      return;
    }
    setLinkError('');
    push({ url });
    setLink('');
  };

  const remove = (index) => onChange(images.filter((_, i) => i !== index));
  const makeMain = (index) => onChange([images[index], ...images.filter((_, i) => i !== index)]);

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">
        {label} <span className="font-normal text-mute">({images.length}/{max})</span>
      </legend>

      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        <AnimatePresence initial={false}>
          {images.map((image, i) => (
            <motion.li key={image.url} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="group relative overflow-hidden rounded-2xl ring-1 ring-line">
              <ProductImage src={image.url} name={`Picture ${i + 1}`} alt={`Picture ${i + 1}`} ratio="aspect-[4/5]" />
              {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-turmeric-400 px-2 py-0.5 text-xs font-bold text-ink">Main</span>}
              <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-linear-to-t from-dye-950/70 to-transparent p-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                {i > 0 && (
                  <button type="button" aria-label={`Make picture ${i + 1} the main picture`} onClick={() => makeMain(i)} className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-ink hover:bg-white">
                    <Star className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button type="button" aria-label={`Remove picture ${i + 1}`} onClick={() => remove(i)} className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-madder-600 hover:bg-white">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
        {Array.from({ length: uploading }, (_, i) => (
          <li key={`up-${i}`} className="skeleton aspect-[4/5] rounded-2xl" role="status" aria-label="Uploading picture" />
        ))}
        {room > 0 && (
          <li>
            <button type="button" onClick={() => fileRef.current?.click()} className="grid aspect-[4/5] w-full place-items-center rounded-2xl border-2 border-dashed border-dye-300 bg-dye-50/60 text-dye-700 transition hover:bg-dye-50">
              <span className="flex flex-col items-center gap-1 text-sm font-semibold">
                <ImagePlus className="h-6 w-6" aria-hidden="true" /> Upload
              </span>
            </button>
          </li>
        )}
      </ul>
      <input ref={fileRef} type="file" accept={TYPES.join(',')} multiple={max > 1} className="sr-only" aria-label="Choose pictures to upload" onChange={onFiles} tabIndex={-1} />

      {room > 0 && (
        <div className="mt-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden="true" />
              <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addLink();
                  }
                }}
                aria-label="Or paste a picture link"
                placeholder="Or paste a picture link (https://...)"
                className={`${fieldClasses(Boolean(linkError))} pl-9`}
              />
            </div>
            <Button variant="secondary" onClick={addLink}>
              Add link
            </Button>
          </div>
          {linkError && <p role="alert" className="mt-1.5 text-sm text-madder-600">{linkError}</p>}
          <p className="mt-1.5 text-sm text-mute">JPG, PNG or WebP, up to {MAX_MB} MB each. Uploading needs Cloudinary set up on the backend.</p>
        </div>
      )}
    </fieldset>
  );
}
