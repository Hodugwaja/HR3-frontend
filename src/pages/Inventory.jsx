import React, { useState } from 'react';
import { api, saveProductStock, fetchCatalog } from '../api/client';
import { useLoad } from '../hooks/useLoad';
import { Notice } from '../components/common';
import { groupProducts, stockPercent, stockFields, validateStock } from '../domain/catalog.js';

const format = value => Number(value).toLocaleString('ko-KR');

function StockEditor({ group, onClose, onSaved }) {
  const [rows, setRows] = useState(() => group.items.map(item => ({ ...item, productItemMaxCount: item.productItemMaxCount ?? '' })));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function change(index, key, value) {
    setRows(previous => previous.map((row, i) => i === index ? { ...row, [key]: value } : row));
  }
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const values = validateStock(rows);
      await saveProductStock(group.productNumber, rows.map((row, i) => ({ productItemNumber: row.productItemNumber, ...values[i] })));
      await onSaved();
      onClose();
    } catch (error) {
      setError(`${error.message} 이미 반영된 옵션이 있을 수 있으니 재시도 전 확인하세요.`);
    } finally { setBusy(false); }
  }
  return <form onSubmit={submit}>
    <div className="page-heading"><h1>{group.productName} 재고 수정</h1><div className="heading-actions"><button type="button" className="text-button" onClick={onClose} disabled={busy}>취소</button><button disabled={busy}>수정</button></div></div>
    <Notice error={error} />
    <div className="stock-edit-table">
      <div className="stock-edit-row stock-edit-header"><strong>물품</strong>{stockFields.map(([key, label]) => <strong key={key}>{label}</strong>)}</div>
      {rows.map((row, index) => <div className="stock-edit-row" key={row.productItemNumber}><h2>{row.productItemName}</h2>{stockFields.map(([key, label]) => <label key={key}><span>{label}</span><input type="number" min="0" step="1" required={key !== 'productItemMaxCount'} placeholder={key === 'productItemMaxCount' ? '무제한' : undefined} aria-label={`${row.productItemName} ${label}`} value={row[key]} disabled={busy} onChange={event => change(index, key, event.target.value)} /></label>)}</div>)}
    </div>
  </form>;
}

function InventoryGroup({ group, canEdit, onEdit }) {
  return <section className="inventory-group">
    <div className="page-heading"><div className="product-heading"><h1>{group.productName}</h1>{canEdit && <button className="text-button" onClick={onEdit}>재고 수정</button>}</div><strong className="starting-price">{format(Math.min(...group.items.map(item => item.productItemCost)))}~</strong></div>
    <div className="inventory-options">{group.items.map(item => <article className={`inventory-option ${item.productItemLeft <= 0 ? 'sold-out' : ''}`} key={item.productItemNumber}>
      <div className="option-heading"><h2>{item.productItemName}</h2><strong>{format(item.productItemCost)}</strong></div>
      <div className="stock-track" role="meter" aria-label="남은 재고 비율" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stockPercent(item)}><span style={{ width: `${stockPercent(item)}%` }} /></div>
      <p>{item.productItemCount}개 중 {item.productItemLeft}개 남음 (인당 최대 구매 수 : {item.productItemMaxCount > 0 ? `${item.productItemMaxCount}개` : '무제한'})</p>
    </article>)}</div>
  </section>;
}
export default function Inventory({ canEdit = false }) {
  const { data, setData, error } = useLoad(fetchCatalog);
  const [editing, setEditing] = useState(null);
  const groups = groupProducts(data ?? []);
  if (editing && canEdit) return <StockEditor group={editing} onClose={() => setEditing(null)} onSaved={async () => setData(await fetchCatalog())} />;
  return <><Notice error={error} />{!data && !error && <p>불러오는 중…</p>}{data?.length === 0 && <p>등록된 상품이 없습니다.</p>}{groups.map(group => <InventoryGroup key={group.productNumber} group={group} canEdit={canEdit} onEdit={() => setEditing(group)} />)}</>;
}
