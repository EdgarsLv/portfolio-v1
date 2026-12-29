import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CubeComponent } from '../../components/cube/cube.component';
import { RevealDirective } from '../../directives/reveal.directive';

type Tech = { file: string; name: string };

@Component({
  selector: 'app-about',
  imports: [RouterLink, CubeComponent, RevealDirective],
  templateUrl: './about.component.html',
  styleUrl: './about.component.css',
})
export class AboutComponent {
  protected readonly rows: { label: string; items: Tech[] }[] = [
    {
      label: 'Frontend',
      items: [
        { file: 'angular.svg', name: 'Angular' },
        { file: 'react.svg', name: 'React' },
        { file: 'reactnative.svg', name: 'React Native' },
        { file: 'typescript.svg', name: 'TypeScript' },
        { file: 'javascript.svg', name: 'JavaScript' },
        { file: 'redux.svg', name: 'Redux' },
        { file: 'zustand.webp', name: 'Zustand' },
        { file: 'tailwind.svg', name: 'Tailwind CSS' },
        { file: 'css.svg', name: 'CSS3' },
      ],
    },
    {
      label: 'Backend and tools',
      items: [
        { file: 'net.svg', name: '.NET' },
        { file: 'postgresql.svg', name: 'PostgreSQL' },
        { file: 'mysql.svg', name: 'MySQL' },
        { file: 'supabase.svg', name: 'Supabase' },
        { file: 'firebase.svg', name: 'Firebase' },
        { file: 'git.svg', name: 'Git' },
        { file: 'inkscape.webp', name: 'Inkscape' },
      ],
    },
  ];
}
