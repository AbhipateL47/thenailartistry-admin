import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAdminProductByCode, useUpdateProductByCode, getErrorMessage } from "@/features/products/hooks/useAdminProductMutations";
import { useImageUpload, UploadedImage } from "@/shared/hooks/useImageUpload";
import { ImageUpload as ImageUploadComponent } from "@/features/products/components/ImageUpload";
import { toast } from "@/shared/utils/toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminProductAttributes, ProductAttribute } from "@/features/products/hooks/useAdminProductAttributes";

const NAME_REGEX = /[^a-zA-Z0-9\s\-'&,.()]/;

export default function EditProduct() {
  const navigate = useNavigate();
  const { productCode: productCodeParam } = useParams<{ productCode: string }>();
  const productCode = productCodeParam?.toUpperCase() || "";

  const { data: product, isLoading: isLoadingProduct, isError, error } = useAdminProductByCode(productCode);
  const updateMutation = useUpdateProductByCode();

  const [title, setTitle] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [price, setPrice] = useState("");
  const [mrp, setMrp] = useState("");
  const [stock, setStock] = useState("");
  const [sku, setSku] = useState("");
  const [tags, setTags] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isOnSale, setIsOnSale] = useState(false);
  const [salePercent, setSalePercent] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string[]>>({});

  const { data: productAttributes = [], isLoading: isLoadingAttributes } = useAdminProductAttributes(true);

  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [primaryImageIndex, setPrimaryImageIndex] = useState<number>(0);
  const { uploadImages: uploadImagesFn, deleteImages: deleteImagesFn, uploadProgress, isUploading } = useImageUpload();

  const handleImageUpload = async (files: File[]) => {
    const newImages = await uploadImagesFn(files);
    setUploadedImages(prev => [...prev, ...newImages]);
    return newImages;
  };

  const handleImageRemove = async (index: number) => {
    const imageToRemove = uploadedImages[index];
    setUploadedImages(uploadedImages.filter((_, i) => i !== index));
    if (primaryImageIndex === index) setPrimaryImageIndex(0);
    else if (primaryImageIndex > index) setPrimaryImageIndex(primaryImageIndex - 1);
    if (imageToRemove?.publicId) {
      try { await deleteImagesFn([imageToRemove.publicId]); } catch { /* ignore */ }
    }
  };

  const isLoading = updateMutation.isPending || isUploading;

  useEffect(() => {
    if (!product) return;
    setTitle(product.title || "");
    setName(product.name || "");
    setDescription(product.description || "");
    setShortDescription(product.shortDescription || "");
    setPrice(product.variants?.[0]?.price?.toString() || "");
    setMrp(product.variants?.[0]?.mrp?.toString() || "");
    setStock(product.variants?.[0]?.stock?.toString() || "");
    setSku(product.variants?.[0]?.sku || "");
    setTags(product.tags?.join(", ") || "");
    setStatus((product.status as "active" | "inactive") || "active");
    setIsFeatured(product.isFeatured || false);
    setIsOnSale(product.isOnSale || false);
    setSalePercent(product.salePercent?.toString() || "");

    const existingImages: UploadedImage[] = [];
    if (product.gallery && Array.isArray(product.gallery)) {
      product.gallery.forEach((img: any) => {
        if (typeof img === "string") {
          existingImages.push({ original: img, resolutions: { "1080p": img, "720p": img, "480p": img }, publicId: "" });
        } else if (img.original) {
          existingImages.push(img);
        }
      });
    }
    if (product.primaryImage) {
      existingImages.unshift({
        original: product.primaryImage,
        resolutions: { "1080p": product.primaryImage, "720p": product.primaryImage, "480p": product.primaryImage },
        publicId: "",
      });
      setPrimaryImageIndex(0);
    }
    setUploadedImages(existingImages);

    if (product.variants?.[0]?.attributes) {
      const attrs = product.variants[0].attributes || {};
      const converted: Record<string, string[]> = {};
      Object.entries(attrs).forEach(([k, v]) => {
        converted[k] = Array.isArray(v) ? v : [v as string];
      });
      setSelectedAttributes(converted);
    }
  }, [product]);

  const clearFieldError = (field: string) =>
    setFieldErrors(prev => ({ ...prev, [field]: "" }));

  const validateForm = (): Record<string, string> => {
    const errors: Record<string, string> = {};

    if (!title.trim()) errors.title = "Title is required";

    if (!name.trim()) {
      errors.name = "Name is required";
    } else if (NAME_REGEX.test(name.trim())) {
      errors.name = "Name must not contain special characters (allowed: letters, numbers, spaces, - ' & , . ())";
    }

    if (!shortDescription.trim()) errors.shortDescription = "Short description is required";
    if (!description.trim()) errors.description = "Description is required";

    const tagsArr = tags.split(",").map(t => t.trim()).filter(Boolean);
    if (tagsArr.length === 0) errors.tags = "At least one tag is required";

    if (!price.trim()) {
      errors.price = "Price is required";
    } else {
      const p = parseFloat(price);
      if (isNaN(p) || p < 0) errors.price = "Price must be a valid positive number";
      else if (p > 999999) errors.price = "Price cannot exceed ₹9,99,999";
    }

    if (mrp.trim()) {
      const m = parseFloat(mrp);
      if (isNaN(m) || m < 0) errors.mrp = "MRP must be a valid positive number";
      else if (m > 999999) errors.mrp = "MRP cannot exceed ₹9,99,999";
    }

    if (!stock.trim()) {
      errors.stock = "Stock is required";
    } else {
      const s = parseInt(stock, 10);
      if (isNaN(s) || s < 0) errors.stock = "Stock must be a valid whole number (0 or more)";
      else if (s > 500) errors.stock = "Stock cannot exceed 500 units";
    }

    if (uploadedImages.length === 0) errors.images = "At least one product image is required";

    if (isOnSale) {
      if (!salePercent.trim()) {
        errors.salePercent = "Discount percentage is required when On Sale is enabled";
      } else {
        const sp = parseFloat(salePercent);
        if (isNaN(sp) || sp < 0 || sp > 100) errors.salePercent = "Discount must be between 0 and 100";
      }
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!productCode) {
      toast.error("Product code is missing");
      return;
    }

    const errors = validateForm();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const priceNum = parseFloat(price);
    const roundedPrice = Math.round(priceNum * 100) / 100;
    const mrpNum = mrp.trim() ? parseFloat(mrp) : undefined;
    const roundedMrp = mrpNum !== undefined ? Math.round(mrpNum * 100) / 100 : undefined;
    const stockNum = stock.trim() ? parseInt(stock, 10) : 0;
    const salePercentNum = salePercent.trim() ? parseFloat(salePercent) : undefined;

    const tagsArray = tags.split(",").map(t => t.trim()).filter(Boolean);
    const primaryImage = uploadedImages[primaryImageIndex]?.resolutions["1080p"] || uploadedImages[primaryImageIndex]?.original || "";
    const gallery = uploadedImages.filter((_, i) => i !== primaryImageIndex).map(img => img.resolutions["1080p"] || img.original);

    try {
      await updateMutation.mutateAsync({
        productCode,
        data: {
          title: title.trim(),
          name: name.trim(),
          description: description.trim() || undefined,
          shortDescription: shortDescription.trim() || undefined,
          tags: tagsArray.length > 0 ? tagsArray : undefined,
          status,
          primaryImage: primaryImage || undefined,
          gallery: gallery.length > 0 ? gallery : undefined,
          isFeatured,
          isOnSale,
          salePercent: salePercentNum,
          variants: [{
            price: roundedPrice,
            mrp: roundedMrp,
            stock: stockNum,
            sku: sku.trim() || undefined,
            attributes: Object.keys(selectedAttributes).length > 0 ? selectedAttributes : undefined,
          }],
        },
      });
      toast.success("Product updated successfully");
      navigate("/products");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (isLoadingProduct) {
    return (
      <div className="space-y-6 w-full max-w-full overflow-x-hidden">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-8 w-48" />
          </div>
        </div>
        <Card>
          <CardHeader><Skeleton className="h-6 w-40" /></CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[0, 1].map(i => <div key={i} className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-10 w-full" /></div>)}
              </div>
              <div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-10 w-full" /></div>
              <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-24 w-full" /></div>
              <div className="grid grid-cols-3 gap-4">
                {[0, 1, 2].map(i => <div key={i} className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>)}
              </div>
              <div className="flex justify-end gap-4 pt-4">
                <Skeleton className="h-10 w-24" /><Skeleton className="h-10 w-32" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/products")}><ArrowLeft className="h-4 w-4" /></Button>
          <h1 className="text-3xl font-semibold">Edit Product</h1>
        </div>
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-destructive">{error instanceof Error ? error.message : "Product not found"}</p>
            <Button onClick={() => navigate("/products")} className="mt-4">Back to Products</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const fe = fieldErrors;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/products")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <nav className="text-sm text-muted-foreground mb-2">
            <span>Home</span><span className="mx-2">/</span>
            <span>Products</span><span className="mx-2">/</span>
            <span className="text-foreground">Edit Product</span>
          </nav>
          <h1 className="text-3xl font-semibold">Edit Product</h1>
          <p className="text-muted-foreground mt-1">Update product information</p>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Product Information</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="title">Title <span className="text-destructive">*</span></Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); clearFieldError("title"); }}
                  placeholder="Product title"
                  disabled={isLoading}
                  className={fe.title ? "border-destructive focus-visible:ring-destructive" : ""}
                />
                {fe.title && <p className="text-xs text-destructive">{fe.title}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="name">Name <span className="text-destructive">*</span></Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => { setName(e.target.value); clearFieldError("name"); }}
                  placeholder="Product name"
                  disabled={isLoading}
                  className={fe.name ? "border-destructive focus-visible:ring-destructive" : ""}
                />
                {fe.name && <p className="text-xs text-destructive">{fe.name}</p>}
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="shortDescription">Short Description <span className="text-destructive">*</span></Label>
              <Input
                id="shortDescription"
                value={shortDescription}
                onChange={(e) => { setShortDescription(e.target.value); clearFieldError("shortDescription"); }}
                placeholder="Brief description shown in listings"
                disabled={isLoading}
                className={fe.shortDescription ? "border-destructive focus-visible:ring-destructive" : ""}
              />
              {fe.shortDescription && <p className="text-xs text-destructive">{fe.shortDescription}</p>}
            </div>

            <div className="space-y-1">
              <Label htmlFor="description">Description <span className="text-destructive">*</span></Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => { setDescription(e.target.value); clearFieldError("description"); }}
                placeholder="Full product description"
                rows={4}
                disabled={isLoading}
                className={fe.description ? "border-destructive focus-visible:ring-destructive" : ""}
              />
              {fe.description && <p className="text-xs text-destructive">{fe.description}</p>}
            </div>

            <div className="space-y-1">
              <Label htmlFor="tags">Tags <span className="text-destructive">*</span></Label>
              <Input
                id="tags"
                value={tags}
                onChange={(e) => { setTags(e.target.value); clearFieldError("tags"); }}
                placeholder="tag1, tag2, tag3 (comma-separated)"
                disabled={isLoading}
                className={fe.tags ? "border-destructive focus-visible:ring-destructive" : ""}
              />
              {fe.tags
                ? <p className="text-xs text-destructive">{fe.tags}</p>
                : <p className="text-xs text-muted-foreground">Separate multiple tags with commas</p>
              }
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-1">
                <Label htmlFor="price">Price (₹) <span className="text-destructive">*</span></Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  max="999999"
                  value={price}
                  onChange={(e) => { setPrice(e.target.value); clearFieldError("price"); }}
                  placeholder="0.00"
                  disabled={isLoading}
                  className={fe.price ? "border-destructive focus-visible:ring-destructive" : ""}
                />
                {fe.price && <p className="text-xs text-destructive">{fe.price}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="mrp">MRP (₹)</Label>
                <Input
                  id="mrp"
                  type="number"
                  step="0.01"
                  min="0"
                  max="999999"
                  value={mrp}
                  onChange={(e) => { setMrp(e.target.value); clearFieldError("mrp"); }}
                  placeholder="0.00"
                  disabled={isLoading}
                  className={fe.mrp ? "border-destructive focus-visible:ring-destructive" : ""}
                />
                {fe.mrp && <p className="text-xs text-destructive">{fe.mrp}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="stock">Stock</Label>
                <Input
                  id="stock"
                  type="number"
                  min="0"
                  max="500"
                  value={stock}
                  onChange={(e) => { setStock(e.target.value); clearFieldError("stock"); }}
                  placeholder="0"
                  disabled={isLoading}
                  className={fe.stock ? "border-destructive focus-visible:ring-destructive" : ""}
                />
                {fe.stock
                  ? <p className="text-xs text-destructive">{fe.stock}</p>
                  : <p className="text-xs text-muted-foreground">Max 500 units</p>
                }
              </div>

              <div className="space-y-1">
                <Label htmlFor="sku">SKU</Label>
                <Input
                  id="sku"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="SKU code"
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <RadioGroup value={status} onValueChange={(v) => setStatus(v as "active" | "inactive")}>
                <RadioGroupItem value="active" label="Active" />
                <RadioGroupItem value="inactive" label="Inactive" />
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label>Product Images <span className="text-destructive">*</span></Label>
              {fe.images && <p className="text-xs text-destructive">{fe.images}</p>}
              <ImageUploadComponent
                uploadedImages={uploadedImages}
                onImagesChange={(imgs) => { setUploadedImages(imgs); if (imgs.length > 0) clearFieldError("images"); }}
                onImageRemove={handleImageRemove}
                primaryImageIndex={primaryImageIndex}
                onPrimaryImageChange={setPrimaryImageIndex}
                uploadImages={handleImageUpload}
                uploadProgress={uploadProgress}
                isUploading={isUploading}
                maxImages={10}
              />
            </div>

            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                <Checkbox id="isFeatured" checked={isFeatured} onCheckedChange={(c) => setIsFeatured(c as boolean)} disabled={isLoading} />
                <Label htmlFor="isFeatured" className="cursor-pointer">Featured</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="isOnSale"
                  checked={isOnSale}
                  onCheckedChange={(c) => { setIsOnSale(c as boolean); clearFieldError("salePercent"); }}
                  disabled={isLoading}
                />
                <Label htmlFor="isOnSale" className="cursor-pointer">On Sale</Label>
              </div>
            </div>

            {isOnSale && (
              <div className="space-y-1">
                <Label htmlFor="salePercent">Discount Percentage (%) <span className="text-destructive">*</span></Label>
                <Input
                  id="salePercent"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={salePercent}
                  onChange={(e) => { setSalePercent(e.target.value); clearFieldError("salePercent"); }}
                  placeholder="e.g. 20"
                  disabled={isLoading}
                  className={fe.salePercent ? "border-destructive focus-visible:ring-destructive" : ""}
                />
                {fe.salePercent && <p className="text-xs text-destructive">{fe.salePercent}</p>}
              </div>
            )}

            {!isLoadingAttributes && productAttributes.length > 0 && (
              <div className="space-y-4">
                <Label>Product Attributes</Label>
                <p className="text-xs text-muted-foreground">
                  Select attribute values for this product. Multiple values per attribute are allowed.
                </p>
                <div className="space-y-6">
                  {productAttributes.map((attribute: ProductAttribute) => {
                    const selectedValues = selectedAttributes[attribute.slug] || [];
                    return (
                      <div key={attribute._id} className="space-y-3">
                        <Label className="text-base font-medium">{attribute.name}</Label>
                        <div className="grid grid-cols-3 md:grid-cols-6 lg:grid-cols-8 gap-3">
                          {attribute.values.map((value) => (
                            <div key={value} className="flex items-center space-x-2">
                              <Checkbox
                                id={`attr-${attribute.slug}-${value}`}
                                checked={selectedValues.includes(value)}
                                onCheckedChange={(checked) => {
                                  setSelectedAttributes(prev => {
                                    const cur = prev[attribute.slug] || [];
                                    if (checked) return { ...prev, [attribute.slug]: [...cur, value] };
                                    const updated = cur.filter(v => v !== value);
                                    if (updated.length === 0) {
                                      const { [attribute.slug]: _, ...rest } = prev;
                                      return rest;
                                    }
                                    return { ...prev, [attribute.slug]: updated };
                                  });
                                }}
                                disabled={isLoading}
                              />
                              <Label htmlFor={`attr-${attribute.slug}-${value}`} className="cursor-pointer text-sm font-normal">
                                {value}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-4 pt-4">
              <Button type="button" variant="outline" onClick={() => navigate("/products")} disabled={isLoading}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Product
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
