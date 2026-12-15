import { init, use } from "echarts/core";
import { BarChart, LineChart, RadarChart } from "echarts/charts";
import { GridComponent, RadarComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

let registered = false;

export function initPortfolioChart(container: HTMLElement) {
  if (!registered) {
    use([
      BarChart,
      LineChart,
      RadarChart,
      GridComponent,
      RadarComponent,
      TooltipComponent,
      CanvasRenderer,
    ]);
    registered = true;
  }
  return init(container, undefined, { renderer: "canvas" });
}
