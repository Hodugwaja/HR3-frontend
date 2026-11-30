import React, { useState } from 'react';
import { api } from '../api/client';
import { useLoad } from '../hooks/useLoad';
import { Notice, Money } from '../components/common';

// 수정 기능은 권한이 있는 계정에서만 렌더링합니다.
function StockEditor({ product, onSave }) {
  const [stock, setStock] = useState(String(product.stock));
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    try {
      await onSave(product.id, Number(stock));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="inline" onSubmit={handleSubmit}>
      <input aria-label={`${product.name} 재고`} type="number" min="0" step="1" required
        value={stock} onChange={event => setStock(event.target.value)} />
      <button disabled={isSaving}>저장</button>
    </form>
  );
}

export default function Inventory({ canEdit = false }) {
  const { data: products, setData: setProducts, error, setError } = useLoad(api.products);

  async function saveStock(productId, stock) {
    if (!canEdit) return;
    try {
      const updatedProduct = await api.stock(productId, stock);
      setProducts(previous => previous.map(product => product.id === productId ? updatedProduct : product));
      setError('');
    } catch (error) {
      setError(error.message);
    }
  }

  return (
    <>
      <h1>재고 현황</h1>
      <p className="muted">{canEdit ? '상품별 재고를 확인하고 수정합니다.' : '상품별 남은 수량을 확인합니다.'}</p>
      <Notice error={error} />
      <section className="panel">
        {!products && !error && <p>불러오는 중…</p>}
        {products?.length === 0 && <p>등록된 상품이 없습니다.</p>}
        {products?.map(product => (
          <article className="item" key={product.id}>
            <div>
              <strong>{product.name}</strong>
              <p className="muted"><Money value={product.price} /> · 재고 {product.stock}개</p>
            </div>
            {canEdit && <StockEditor product={product} onSave={saveStock} />}
          </article>
        ))}
      </section>
    </>
  );
}
