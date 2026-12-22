import { DEFAULT_PRODUCT_IMAGE, resolveImageUrl } from '../utils/format'

export default function ProductImage({ src, alt = 'Sản phẩm', className = '' }) {
  return (
    <img
      src={resolveImageUrl(src)}
      alt={alt}
      onError={(e) => {
        if (e.currentTarget.src !== DEFAULT_PRODUCT_IMAGE) {
          e.currentTarget.src = DEFAULT_PRODUCT_IMAGE
        }
      }}
      className={className}
    />
  )
}
