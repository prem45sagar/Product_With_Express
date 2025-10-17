const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const PRODUCTS_FILE = path.join(__dirname, 'products.json');

app.use(express.json());

function readProducts() {
  try {
    if (!fs.existsSync(PRODUCTS_FILE)) return [];
    const data = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    if (!data) return [];
    return JSON.parse(data);
  } catch {
    return [];
  }
}

function writeProducts(products) {
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
}

function validateProductInput(product, partial = false) {
  if (!partial) {
    if (
      typeof product.name !== 'string' || !product.name.trim() ||
      typeof product.price !== 'number' ||
      typeof product.inStock !== 'boolean'
    ) return false;
  } else {
    if ('name' in product && (typeof product.name !== 'string' || !product.name.trim())) return false;
    if ('price' in product && typeof product.price !== 'number') return false;
    if ('inStock' in product && typeof product.inStock !== 'boolean') return false;
  }
  return true;
}

app.get('/products', (req, res) => {
  const products = readProducts();
  res.json(products);
});

app.get('/products/instock', (req, res) => {
  const products = readProducts();
  const inStockProducts = products.filter(p => p.inStock === true);
  res.json(inStockProducts);
});

app.post('/products', (req, res) => {
  const newProduct = req.body;
  if (!validateProductInput(newProduct)) {
    return res.status(400).json({ error: 'Invalid input. Required fields: name (string), price (number), inStock (boolean).' });
  }
  const products = readProducts();
  const maxId = products.reduce((max, p) => (p.id > max ? p.id : max), 0);
  const productToAdd = {
    id: maxId + 1,
    name: newProduct.name.trim(),
    price: newProduct.price,
    inStock: newProduct.inStock
  };
  products.push(productToAdd);
  try {
    writeProducts(products);
    res.status(201).json(productToAdd);
  } catch {
    res.status(500).json({ error: 'Failed to save product' });
  }
});

app.put('/products/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid product ID' });

  const updates = req.body;
  if (!validateProductInput(updates, true)) {
    return res.status(400).json({ error: 'Invalid input for update. Allowed fields: name (string), price (number), inStock (boolean).' });
  }

  const products = readProducts();
  const productIndex = products.findIndex(p => p.id === id);
  if (productIndex === -1) return res.status(404).json({ error: 'Product not found' });

  if ('name' in updates) products[productIndex].name = updates.name.trim();
  if ('price' in updates) products[productIndex].price = updates.price;
  if ('inStock' in updates) products[productIndex].inStock = updates.inStock;

  try {
    writeProducts(products);
    res.json(products[productIndex]);
  } catch {
    res.status(500).json({ error: 'Failed to update product' });
  }
});

app.delete('/products/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid product ID' });

  const products = readProducts();
  const productIndex = products.findIndex(p => p.id === id);
  if (productIndex === -1) return res.status(404).json({ error: 'Product not found' });

  products.splice(productIndex, 1);

  try {
    writeProducts(products);
    res.json({ message: 'Product deleted successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});