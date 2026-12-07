/** Order form types, validation function, and field configs for the checkout page. */

export interface FormValues {
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_province: string;
  shipping_postal_code: string;
  shipping_cost: string;
  discount: string;
  customer_note: string;
}

export type FormErrors = Partial<Record<keyof FormValues, string>>;

export const EMPTY_FORM: FormValues = {
  recipient_name: "",
  recipient_phone: "",
  shipping_address: "",
  shipping_city: "",
  shipping_province: "",
  shipping_postal_code: "",
  shipping_cost: "0",
  discount: "0",
  customer_note: "",
};

const PHONE_PATTERN = /^[+\d][\d\s-]{6,}$/;
const POSTAL_PATTERN = /^\d{4,10}$/;

export interface FieldConfig {
  name: keyof FormValues;
  label: string;
  type?: string;
  multiline?: boolean;
  placeholder?: string;
  optional?: boolean;
}

export const FIELDS: FieldConfig[] = [
  { name: "recipient_name", label: "Recipient name" },
  { name: "recipient_phone", label: "Recipient phone", type: "tel" },
  { name: "shipping_address", label: "Shipping address", type: "text" },
  { name: "shipping_city", label: "City" },
  { name: "shipping_province", label: "Province" },
  { name: "shipping_postal_code", label: "Postal code", type: "text" },
  { name: "shipping_cost", label: "Shipping cost (Rp)", type: "number" },
  { name: "discount", label: "Discount (Rp)", type: "number" },
  {
    name: "customer_note",
    label: "Customer note",
    multiline: true,
    optional: true,
    placeholder: "Optional delivery notes…",
  },
];

/** Parse a currency-ish string input into a non-negative number (0 when blank/invalid). */
export function parseAmount(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.recipient_name.trim()) {
    errors.recipient_name = "Recipient name is required.";
  }

  if (!values.recipient_phone.trim()) {
    errors.recipient_phone = "A phone number is required.";
  } else if (!PHONE_PATTERN.test(values.recipient_phone.trim())) {
    errors.recipient_phone = "Enter a valid phone number.";
  }

  if (!values.shipping_address.trim()) {
    errors.shipping_address = "A shipping address is required.";
  }

  if (!values.shipping_city.trim()) {
    errors.shipping_city = "City is required.";
  }

  if (!values.shipping_province.trim()) {
    errors.shipping_province = "Province is required.";
  }

  if (!values.shipping_postal_code.trim()) {
    errors.shipping_postal_code = "Postal code is required.";
  } else if (!POSTAL_PATTERN.test(values.shipping_postal_code.trim())) {
    errors.shipping_postal_code = "Enter a valid postal code.";
  }

  if (values.shipping_cost.trim() && Number(values.shipping_cost) < 0) {
    errors.shipping_cost = "Shipping cost cannot be negative.";
  }

  if (values.discount.trim() && Number(values.discount) < 0) {
    errors.discount = "Discount cannot be negative.";
  }

  return errors;
}
