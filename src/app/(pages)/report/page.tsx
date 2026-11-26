"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { IHarvest } from "@/types/Harvest";
import api from "@/services/api";
import styles from "./Reports.module.css";

function formatHarvestTime(value: string | undefined) {
  if (!value) return "—";

  const time = value.match(/(?:T|\s|^)(\d{1,2}):(\d{2})/);
  if (time) return `${time[1].padStart(2, "0")}:${time[2]}`;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const Reports = () => {
  const searchParams = useSearchParams();

  const page = Number(searchParams.get("page")) || 1;

  const [harvests, setHarvests] = useState<IHarvest[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((item) => item !== id)
    );
  };

  const handleDelete = async () => {
    if (selectedIds.length === 0) {
      alert("Selecione pelo menos um registro para excluir.");
      return;
    }

    if (!confirm("Deseja realmente excluir os registros selecionados?")) return;

    try {
      await api.delete("/harvests", {
        data: { ids: selectedIds },
      });

      // Atualiza a lista após excluir
      setHarvests((prev) => prev.filter((h) => !selectedIds.includes(h._id)));
      setSelectedIds([]);

      alert("Registros excluídos com sucesso!");
    } catch (error) {
      console.error("Erro ao excluir registros:", error);
      alert("Erro ao excluir registros.");
    }
  };

  useEffect(() => {
    let isCurrentRequest = true;

    const fetchHarvests = async () => {
      setLoading(true);
      setLoadError(null);

      try {
        const res = await api.get(`/harvests/paginated?page=${page}&limit=10`);
        if (!isCurrentRequest) return;

        setCurrentPage(res.data.currentPage ?? page);
        setTotalPages(res.data.totalPages ?? 1);
        setHarvests(Array.isArray(res.data.harvests) ? res.data.harvests : []);
      } catch (error) {
        console.error("Erro ao buscar harvests:", error);
        if (isCurrentRequest) {
          setHarvests([]);
          setLoadError("Não foi possível carregar os registros. Tente novamente.");
        }
      } finally {
        if (isCurrentRequest) setLoading(false);
      }
    };

    fetchHarvests();

    return () => {
      isCurrentRequest = false;
    };
  }, [page]);

  if (loading) return <div>Carregando dados...</div>;

  return (
    <>
      {/* Botões */}
      <div className={styles.buttonContainer}>
        <button className="btn btn-primary">Criar Registro</button>
        <button className="btn btn-primary" onClick={handleDelete}>
          Excluir Registro
        </button>
      </div>

      {/* Tabela */}
      <div className={styles.table}>
        <div className={styles.userList}>
          {/* Cabeçalho */}
          <div className={styles.tableHeader}>
            <div className={styles.tableCell}>SELECIONAR</div>
            <div className={styles.tableCell}>ÍNDICE</div>
            <div className={styles.tableCell}>DATA COLHEITA</div>
            <div className={styles.tableCell}>HORA INÍCIO</div>
            <div className={styles.tableCell}>HORA TÉRMINO</div>
            <div className={styles.tableCell}>DURAÇÃO</div>
            <div className={styles.tableCell}>QUANTIDADE COLHIDA</div>
            <div className={styles.tableCell}>PLANTAÇÃO</div>
            <div className={styles.tableCell}>QUALIDADE</div>
          </div>

          {loadError ? (
            <div className={styles.emptyState} role="alert">{loadError}</div>
          ) : harvests.length === 0 ? (
            <div className={styles.emptyState}>Nenhum registro de colheita encontrado.</div>
          ) : harvests.map((harvest, index) => (
            <div className={styles.tableRow} key={harvest._id}>
              <div className={styles.tableCell}>
                <input
                  type="checkbox"
                  className={styles.selectRecord}
                  name="selected_id"
                  value={harvest._id}
                  onChange={(e) => handleSelect(harvest._id, e.target.checked)}
                />
              </div>
              <div className={styles.tableCell}>{(currentPage - 1) * 10 + index + 1}</div>
              <div className={styles.tableCell}>
                {new Date(harvest.harvestDate).toLocaleDateString("pt-BR")}
              </div>
              <div className={styles.tableCell}>{formatHarvestTime(harvest.harvestStart)}</div>
              <div className={styles.tableCell}>{formatHarvestTime(harvest.harvestEnd)}</div>
              <div className={styles.tableCell}>{harvest.harvestDuration}</div>
              <div className={styles.tableCell}>
                {harvest.harvestedQuantity}kg
              </div>
              <div className={styles.tableCell}>
                {harvest.planting?.plantingName || "—"}
              </div>
              <div className={styles.tableCell}>{harvest.quality}/10</div>
            </div>
          ))}
        </div>

        {/* Paginação */}
        {totalPages > 1 && !loadError && (
        <div className={styles.pagination}>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <a
              key={p}
              href={`?page=${p}`}
              className={p === currentPage ? styles.active : styles.pageLink}
            >
              {p}
            </a>
          ))}
        </div>
        )}
      </div>
    </>
  );
};

export default Reports;
