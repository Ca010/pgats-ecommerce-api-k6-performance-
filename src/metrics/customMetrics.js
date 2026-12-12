import { Trend, Rate, Counter, Gauge } from 'k6/metrics';

export const metricasCustomizadas = {
  tempoFluxoCheckout: new Trend('tempo_fluxo_checkout', true),
  taxaErroAplicacao: new Rate('taxa_erro_aplicacao'),
  cadastrosRealizados: new Counter('cadastros_realizados'),
  pedidosCriados: new Counter('pedidos_criados'),
  totalProdutosCatalogo: new Gauge('total_produtos_catalogo'),
};
