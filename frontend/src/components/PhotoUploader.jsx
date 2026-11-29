import { useEffect, useId, useRef, useState } from 'react';
import { IMAGE_LIMITS } from '../constants/config.js';
import { CloseIcon } from './Icons.jsx';

const ALLOWED_TYPE_SET = new Set(IMAGE_LIMITS.ALLOWED_TYPES);

function validateImageFile(file) {
  if (!file) {
    return 'No file selected.';
  }
  if (!ALLOWED_TYPE_SET.has(file.type)) {
    return `"${file.name}" is not a JPEG, PNG, or WebP image.`;
  }
  if (file.size > IMAGE_LIMITS.MAX_SIZE_BYTES) {
    return `"${file.name}" exceeds the ${IMAGE_LIMITS.MAX_SIZE_MB} MB size limit.`;
  }
  return '';
}

export default function PhotoUploader({
  existingImages = [],
  newFiles = [],
  onChangeExisting,
  onChangeNewFiles,
  isUploading = false,
  uploadProgress = 0,
  uploadError = '',
  disabled = false,
}) {
  const inputId = useId();
  const replaceInputRef = useRef(null);
  const addInputRef = useRef(null);
  const replaceTargetRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState('');
  const [previewUrls, setPreviewUrls] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const urls = newFiles.map((file) => URL.createObjectURL(file));

    Promise.resolve().then(() => {
      if (!cancelled) {
        setPreviewUrls(urls);
      }
    });

    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newFiles]);

  const totalCount = existingImages.length + newFiles.length;
  const remainingSlots = Math.max(0, IMAGE_LIMITS.MAX_COUNT - totalCount);
  const combinedError = localError || uploadError;

  function handleAddFiles(fileList) {
    if (disabled || isUploading) {
      return;
    }

    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) {
      return;
    }

    if (totalCount + incoming.length > IMAGE_LIMITS.MAX_COUNT) {
      setLocalError(
        `You can upload at most ${IMAGE_LIMITS.MAX_COUNT} photos (${remainingSlots} slot${remainingSlots === 1 ? '' : 's'} left).`,
      );
      return;
    }

    for (const file of incoming) {
      const errorMsg = validateImageFile(file);
      if (errorMsg) {
        setLocalError(errorMsg);
        return;
      }
    }

    setLocalError('');
    onChangeNewFiles?.([...newFiles, ...incoming]);
  }

  function handleRemoveExisting(index) {
    if (disabled || isUploading) {
      return;
    }
    setLocalError('');
    onChangeExisting?.(existingImages.filter((_, idx) => idx !== index));
  }

  function handleRemoveNew(index) {
    if (disabled || isUploading) {
      return;
    }
    setLocalError('');
    onChangeNewFiles?.(newFiles.filter((_, idx) => idx !== index));
  }

  function triggerReplace(kind, index) {
    if (disabled || isUploading) {
      return;
    }
    replaceTargetRef.current = { kind, index };
    if (replaceInputRef.current) {
      replaceInputRef.current.value = '';
      replaceInputRef.current.click();
    }
  }

  function handleReplaceSelected(event) {
    const file = event.target.files?.[0];
    const target = replaceTargetRef.current;
    replaceTargetRef.current = null;

    if (!file || !target) {
      return;
    }

    const errorMsg = validateImageFile(file);
    if (errorMsg) {
      setLocalError(errorMsg);
      return;
    }

    setLocalError('');
    if (target.kind === 'existing') {
      onChangeExisting?.(
        existingImages.filter((_, idx) => idx !== target.index),
      );
      onChangeNewFiles?.([...newFiles, file]);
    } else {
      onChangeNewFiles?.(
        newFiles.map((item, idx) => (idx === target.index ? file : item)),
      );
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    handleAddFiles(event.dataTransfer?.files);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="font-mono text-label uppercase text-ink"
        >
          Property photos
        </label>
        <span className="font-mono text-kicker uppercase text-ink-2 tabular-nums">
          {totalCount} / {IMAGE_LIMITS.MAX_COUNT} photos
        </span>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled && !isUploading) {
            setIsDragging(true);
          }
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`border-[3px] border-dashed border-ink p-5 transition-colors duration-100 ${
          isDragging ? 'bg-yellow' : 'bg-cream-2'
        }`}
      >
        <input
          ref={addInputRef}
          id={inputId}
          type="file"
          multiple
          accept={IMAGE_LIMITS.ALLOWED_TYPES.join(',')}
          disabled={disabled || isUploading || remainingSlots === 0}
          onChange={(event) => {
            handleAddFiles(event.target.files);
            event.target.value = '';
          }}
          className="sr-only"
        />

        <input
          ref={replaceInputRef}
          type="file"
          accept={IMAGE_LIMITS.ALLOWED_TYPES.join(',')}
          onChange={handleReplaceSelected}
          aria-hidden="true"
          tabIndex={-1}
          className="sr-only"
        />

        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-body-strong text-ink">
              Drop photos here or browse from your device
            </p>
            <p className="font-mono text-kicker uppercase text-ink-2">
              JPEG, PNG, or WebP · Max {IMAGE_LIMITS.MAX_SIZE_MB} MB each · Up
              to {IMAGE_LIMITS.MAX_COUNT} photos
            </p>
          </div>

          <button
            type="button"
            disabled={disabled || isUploading || remainingSlots === 0}
            onClick={() => addInputRef.current?.click()}
            className="nb-btn bg-cream text-ink shrink-0"
          >
            {remainingSlots === 0 ? 'Max 6 reached' : 'Choose photos'}
          </button>
        </div>
      </div>

      {isUploading ? (
        <div
          role="progressbar"
          aria-label="Photo upload progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.min(100, Math.max(0, Math.round(uploadProgress)))}
          className="space-y-1.5"
        >
          <div className="flex items-center justify-between font-mono text-kicker uppercase text-ink tabular-nums">
            <span>Uploading listing and photos…</span>
            <span>
              {Math.min(100, Math.max(0, Math.round(uploadProgress)))}%
            </span>
          </div>
          <div className="h-5 w-full border-[3px] border-ink bg-cream-2">
            <div
              className="h-full bg-green-dark transition-[width] duration-150"
              style={{
                width: `${Math.min(100, Math.max(0, Math.round(uploadProgress)))}%`,
              }}
            />
          </div>
        </div>
      ) : null}

      {combinedError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 border-2 border-ink bg-orange px-3 py-2 text-body text-ink"
        >
          <span className="bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
            ERROR
          </span>
          <span>{combinedError}</span>
        </div>
      ) : null}

      {totalCount > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {existingImages.map((url, index) => (
            <li
              key={`existing-${url}-${index}`}
              className="border-[3px] border-ink bg-cream shadow-sm flex flex-col"
            >
              <div className="relative aspect-[4/3] border-b-[3px] border-ink bg-cream-2 overflow-hidden">
                <img
                  src={url}
                  alt={`Saved property photo ${index + 1}`}
                  width="800"
                  height="600"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-2 top-2 border-2 border-ink bg-cream px-1.5 py-0.5 font-mono text-kicker uppercase text-ink">
                  Saved
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 p-2">
                <button
                  type="button"
                  disabled={disabled || isUploading}
                  onClick={() => triggerReplace('existing', index)}
                  className="min-h-[44px] px-2 font-mono text-kicker uppercase text-ink underline decoration-2 underline-offset-4 disabled:opacity-50"
                >
                  Replace
                </button>
                <button
                  type="button"
                  disabled={disabled || isUploading}
                  onClick={() => handleRemoveExisting(index)}
                  aria-label={`Remove saved photo ${index + 1}`}
                  className="inline-flex h-[44px] w-[44px] items-center justify-center border-2 border-ink bg-orange text-ink disabled:opacity-50"
                >
                  <CloseIcon size={14} />
                </button>
              </div>
            </li>
          ))}

          {newFiles.map((file, index) => (
            <li
              key={`new-${file.name}-${file.size}-${index}`}
              className="border-[3px] border-ink bg-cream shadow-sm flex flex-col"
            >
              <div className="relative aspect-[4/3] border-b-[3px] border-ink bg-cream-2 overflow-hidden">
                {previewUrls[index] ? (
                  <img
                    src={previewUrls[index]}
                    alt={`Selected upload ${file.name}`}
                    width="800"
                    height="600"
                    className="h-full w-full object-cover"
                  />
                ) : null}
                <span className="absolute left-2 top-2 border-2 border-ink bg-yellow px-1.5 py-0.5 font-mono text-kicker uppercase text-ink">
                  New
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 p-2">
                <button
                  type="button"
                  disabled={disabled || isUploading}
                  onClick={() => triggerReplace('new', index)}
                  className="min-h-[44px] px-2 font-mono text-kicker uppercase text-ink underline decoration-2 underline-offset-4 disabled:opacity-50"
                >
                  Replace
                </button>
                <button
                  type="button"
                  disabled={disabled || isUploading}
                  onClick={() => handleRemoveNew(index)}
                  aria-label={`Remove new photo ${file.name}`}
                  className="inline-flex h-[44px] w-[44px] items-center justify-center border-2 border-ink bg-orange text-ink disabled:opacity-50"
                >
                  <CloseIcon size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
