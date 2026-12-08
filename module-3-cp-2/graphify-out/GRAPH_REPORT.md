# Graph Report - module-3-cp-2  (2026-12-08)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 502 nodes · 1041 edges · 33 communities (18 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7490bd9c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- useAuth
- EditProductForm.tsx
- package.json
- EditCategoryForm.tsx
- api.ts
- react
- app/products/[id]/page.tsx
- ProductCard.tsx
- compilerOptions
- @playwright/test
- getCategories
- next
- checkout/page.tsx
- app/layout.tsx
- useCart.ts
- product-fitment.ts
- about/page.tsx
- Field.tsx
- session/route.ts
- login/layout.tsx
- cart/layout.tsx
- checkout/layout.tsx
- dashboard/orders/[order_id]/layout.tsx
- app/orders/layout.tsx
- app/orders/[order_id]/layout.tsx
- profile/layout.tsx
- proxy.ts

## God Nodes (most connected - your core abstractions)
1. `next` - 55 edges
2. `useAuth()` - 48 edges
3. `react` - 42 edges
4. `ErrorState()` - 21 edges
5. `lucide-react` - 21 edges
6. `getCategories()` - 18 edges
7. `EditProductForm()` - 16 edges
8. `compilerOptions` - 16 edges
9. `Header()` - 15 edges
10. `AddProductForm()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `generateStaticParams()` --calls--> `getCategories()`  [EXTRACTED]
  app/categories/[categories_id]/page.tsx → lib/api.ts
- `generateMetadata()` --calls--> `getCategory()`  [EXTRACTED]
  app/categories/[categories_id]/page.tsx → lib/api.ts
- `DeleteCategoryFormProps` --references--> `Category`  [EXTRACTED]
  components/dashboard/DeleteCategoryForm.tsx → lib/types.ts
- `EditCategoryFormProps` --references--> `Category`  [EXTRACTED]
  components/dashboard/EditCategoryForm.tsx → lib/types.ts
- `AdminProductActionsProps` --references--> `Product`  [EXTRACTED]
  app/products/[id]/AdminProductActions.tsx → lib/types.ts

## Import Cycles
- None detected.

## Communities (33 total, 15 thin omitted)

### Community 0 - "useAuth"
Cohesion: 0.06
Nodes (38): POST(), POST(), POST(), LoginPage(), handleSubmit(), RegisterPage(), handleSubmit(), CartPage() (+30 more)

### Community 1 - "EditProductForm.tsx"
Cohesion: 0.07
Nodes (34): AddProductForm(), handleSubmit(), EMPTY_FITMENT, EMPTY_FORM, FitmentDraft, fitmentLabel(), FormErrors, FormValues (+26 more)

### Community 2 - "package.json"
Cohesion: 0.06
Nodes (40): eslintConfig, nextConfig, withAnalyzer, dependencies, cloudinary@^2.11.0, lucide-react@^1.64.0, next@^16.5.1, react@19.3.0 (+32 more)

### Community 3 - "EditCategoryForm.tsx"
Cohesion: 0.08
Nodes (30): DashboardCategoryDetailPage(), generateMetadata(), CategoriesPage(), dynamic, metadata, AddCategoryForm(), handleSubmit(), EMPTY_FORM (+22 more)

### Community 4 - "api.ts"
Cohesion: 0.08
Nodes (34): DashboardOrdersPage(), formatDate(), formatRupiah(), pill(), rupiahFormatter, STATUS_PILL, ActionCard, AdminDashboardPage() (+26 more)

### Community 5 - "react"
Cohesion: 0.14
Nodes (23): Error(), DashboardOrderDetailPage(), formatRupiah(), pill(), Row(), rupiahFormatter, STATUS_PILL, Error() (+15 more)

### Community 6 - "app/products/[id]/page.tsx"
Cohesion: 0.11
Nodes (22): generateMetadata(), ProductDetailPage(), AdminProductActions(), AdminProductActionsProps, generateMetadata(), productCache(), ProductDetailPage(), revalidate (+14 more)

### Community 7 - "ProductCard.tsx"
Cohesion: 0.11
Nodes (20): CategoriesDetailPage(), dynamic, dynamicParams, generateMetadata(), generateStaticParams(), dynamic, metadata, ProductsPage() (+12 more)

### Community 8 - "compilerOptions"
Cohesion: 0.09
Nodes (21): exclude, extends, include, compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules (+13 more)

### Community 9 - "@playwright/test"
Cohesion: 0.11
Nodes (4): PROJECT_ROOT, PROJECT_ROOT, @playwright/test@^1.64.1, @playwright/test

### Community 10 - "getCategories"
Cohesion: 0.14
Nodes (11): CategoriesPage(), dynamic, metadata, Category, Header(), isActiveRoute(), linkClass(), loadCategories() (+3 more)

### Community 11 - "next"
Cohesion: 0.15
Nodes (3): metadata, metadata, next

### Community 12 - "checkout/page.tsx"
Cohesion: 0.29
Nodes (10): CheckoutPage(), handleSubmit(), createOrder(), EMPTY_FORM, FieldConfig, FIELDS, FormErrors, FormValues (+2 more)

### Community 13 - "app/layout.tsx"
Cohesion: 0.29
Nodes (8): inter, metadata, poppins, RootLayout(), ConditionalFooter(), ConditionalHeader(), ConditionalMain(), Footer()

### Community 14 - "useCart.ts"
Cohesion: 0.36
Nodes (7): CartContext, CartContextValue, CartItem, CartProvider(), isCartItem(), parseStoredItems(), readStoredItems()

### Community 15 - "product-fitment.ts"
Cohesion: 0.31
Nodes (8): Fitment, FitmentProduct, getProductFitments(), looseMatch(), normalizeDashes(), PRODUCT_FITMENT, productMatchesVehicle(), VehicleSelection

### Community 16 - "about/page.tsx"
Cohesion: 0.33
Nodes (4): dynamic, metadata, STATS, VALUES

### Community 17 - "Field.tsx"
Cohesion: 0.33
Nodes (4): FIELD_CLASS, FieldConfig, FieldName, FieldProps

## Knowledge Gaps
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `useAuth`, `EditProductForm.tsx`, `package.json`, `EditCategoryForm.tsx`, `api.ts`, `react`, `app/products/[id]/page.tsx`, `ProductCard.tsx`, `getCategories`, `checkout/page.tsx`, `app/layout.tsx`, `about/page.tsx`, `session/route.ts`, `login/layout.tsx`, `cart/layout.tsx`, `checkout/layout.tsx`, `dashboard/orders/[order_id]/layout.tsx`, `app/orders/layout.tsx`, `app/orders/[order_id]/layout.tsx`, `profile/layout.tsx`, `proxy.ts`?**
  _High betweenness centrality (0.300) - this node is a cross-community bridge._
- **Should `useAuth` be split into smaller, more focused modules?**
  _Cohesion score 0.05698778833107191 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `useAuth`, `EditProductForm.tsx`, `package.json`, `EditCategoryForm.tsx`, `api.ts`, `app/products/[id]/page.tsx`, `ProductCard.tsx`, `getCategories`, `checkout/page.tsx`, `app/layout.tsx`, `useCart.ts`, `Field.tsx`?**
  _High betweenness centrality (0.142) - this node is a cross-community bridge._
- **Should `EditProductForm.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06914893617021277 - nodes in this community are weakly interconnected._
- **Why does `useAuth()` connect `useAuth` to `EditProductForm.tsx`, `EditCategoryForm.tsx`, `api.ts`, `react`, `app/products/[id]/page.tsx`, `ProductCard.tsx`, `getCategories`, `checkout/page.tsx`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05656565656565657 - nodes in this community are weakly interconnected._
- **Should `EditCategoryForm.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08170731707317073 - nodes in this community are weakly interconnected._