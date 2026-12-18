import { useState } from "react";
import { getAdminReports } from "../services/adminReportsService";
import useApi from "./useApi";

const PAGE_SIZE = 10;
const EMPTY_FILTERS = { from: "", to: "", branchId: "", search: "" };
const EMPTY_DATA = { branches: [], reports: [] };

export function useAdminReports() {
  const resource = useApi(getAdminReports);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const { branches, reports } = resource.data ?? EMPTY_DATA;
  const { from, to, branchId } = filters;
  const search = filters.search.trim().toLocaleLowerCase("id-ID");
  const invalidRange = Boolean(from && to && from > to);
  const filteredReports = reports.filter((report) => (
    !invalidRange
    && (!from || report.date >= from)
    && (!to || report.date <= to)
    && (!branchId || report.branchId === branchId)
    && (!search || [report.picName, report.branchName].some(
      (name) => name?.toLocaleLowerCase("id-ID").includes(search),
    ))
  )).sort((first, second) => second.date.localeCompare(first.date));

  const counts = { all: filteredReports.length };
  for (const report of filteredReports) {
    counts[report.status] = (counts[report.status] ?? 0) + 1;
  }

  const matchingReports = status === "all"
    ? filteredReports
    : filteredReports.filter((report) => report.status === status);
  const total = matchingReports.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;

  function changeFilter(name, value) {
    setFilters((previous) => ({ ...previous, [name]: value }));
    setPage(1);
  }

  function changeStatus(value) {
    setStatus(value);
    setPage(1);
  }

  function resetFilters() {
    setFilters(EMPTY_FILTERS);
    changeStatus("all");
  }

  function replaceReport(report) {
    resource.update((data) => ({
      ...data,
      reports: data.reports.map((item) => (item.id === report.id ? report : item)),
    }));
  }

  return {
    ...resource,
    filters,
    status,
    counts,
    branches,
    invalidRange,
    changeFilter,
    changeStatus,
    resetFilters,
    replaceReport,
    visibleReports: matchingReports.slice(start, start + PAGE_SIZE),
    pagination: { start, total, page: currentPage, pageCount, pageSize: PAGE_SIZE, setPage },
  };
}
