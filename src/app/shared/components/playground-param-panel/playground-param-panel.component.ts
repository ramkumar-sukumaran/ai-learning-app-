import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface SliderParam {
  type: 'slider';
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
}

export interface SelectParam {
  type: 'select';
  key: string;
  label: string;
  options: { label: string; value: string | number }[];
  value: string | number;
}

export interface ToggleParam {
  type: 'toggle';
  key: string;
  label: string;
  value: boolean;
}

export type Param = SliderParam | SelectParam | ToggleParam;

@Component({
  selector: 'app-playground-param-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './playground-param-panel.component.html',
  styleUrl: './playground-param-panel.component.scss',
})
export class PlaygroundParamPanelComponent {
  @Input({ required: true }) params: Param[] = [];
  @Output() paramChange = new EventEmitter<{ key: string; value: unknown }>();
  @Output() reset = new EventEmitter<void>();
  @Output() run = new EventEmitter<void>();

  readonly collapsed = signal(false);

  onSliderChange(param: SliderParam, value: number): void {
    param.value = value;
    this.paramChange.emit({ key: param.key, value });
  }

  onSelectChange(param: SelectParam, value: string | number): void {
    param.value = value;
    this.paramChange.emit({ key: param.key, value });
  }

  onToggleChange(param: ToggleParam, value: boolean): void {
    param.value = value;
    this.paramChange.emit({ key: param.key, value });
  }

  isSlider(p: Param): p is SliderParam { return p.type === 'slider'; }
  isSelect(p: Param): p is SelectParam { return p.type === 'select'; }
  isToggle(p: Param): p is ToggleParam { return p.type === 'toggle'; }
}
