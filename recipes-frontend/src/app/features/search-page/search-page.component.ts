import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Recipe } from '../../core/models/recipe.model';
import { RecipesApiService } from '../../core/services/recipes-api.service';

@Component({
  selector: 'app-search-page',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './search-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './search-page.component.css'
})
export class SearchPageComponent implements OnInit {
  readonly queryControl = new FormControl('', { nonNullable: true });

  recipes = signal<Recipe[]>([]);
  hasMoreRecipes = signal(false);
  loading = signal(false);
  message = signal('');

  private readonly pageSize = 50;
  
  constructor(
    private readonly recipesApi: RecipesApiService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const query = params.get('query') ?? '';
      this.queryControl.setValue(query, { emitEvent: false });
      if (query.length > 0) {
        this.runSearch(true);
      } else {
        this.recipes.set([]);
        this.message.set('');
      }
    });
  }

  submitSearch(): void {
    this.router.navigate(['/search'], {
      queryParams: { query: this.queryControl.value || null }
    });
  }

  loadMore(): void {
    this.runSearch();
  }

  private runSearch(reset: boolean = false): void {
    const query = this.queryControl.value.trim();

    this.loading.set(true);
    this.message.set('');
    if (reset) {
      this.recipes.set([]);
    }

    const chunkStart = this.recipes().length > 0 ? this.recipes()[this.recipes().length - 1].id : undefined;

    this.recipesApi
      .searchRecipes({
        filter: query,
        size: this.pageSize,
        chunkStart
      })
      .subscribe({
        next: (found) => {
          this.recipes.set([...this.recipes(), ...found]);
          this.hasMoreRecipes.set(found.length === this.pageSize);
          if (this.recipes().length === 0) {
            this.message.set('Pas de recette trouvée');
          }
        },
        error: (err: unknown) => {
          this.message.set(this.getErrorMessage(err));
          this.loading.set(false);
        },
        complete: () => {
          this.loading.set(false);
        }
      });
  }

  private getErrorMessage(err: unknown): string {
    if (typeof err === 'object' && err !== null && 'error' in err) {
      const errorObj = (err as { error?: { message?: string } }).error;
      if (errorObj?.message) {
        return errorObj.message;
      }
    }
    return 'Erreur lors de la recherche';
  }
}
