import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgxExtendedPdfViewerModule } from 'ngx-extended-pdf-viewer';

import { RecipeComment } from '../../core/models/comment.model';
import { Recipe } from '../../core/models/recipe.model';
import { CommentsApiService } from '../../core/services/comments-api.service';
import { RecipesApiService } from '../../core/services/recipes-api.service';

@Component({
  selector: 'app-recipe-detail-page',
  imports: [CommonModule, RouterLink, NgxExtendedPdfViewerModule],
  templateUrl: './recipe-detail-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './recipe-detail-page.component.css',
})
export class RecipeDetailPageComponent implements OnInit {
  recipe = signal<Recipe | null>(null);
  comments = signal<RecipeComment[]>([]);
  loading = signal(true);
  message = signal('');
  query = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly recipesApi: RecipesApiService,
    private readonly commentsApi: CommentsApiService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.query = this.route.snapshot.queryParamMap.get('query') ?? '';

    if (!idParam) {
      this.router.navigate(['/search']);
      return;
    }

    const recipeId = Number(idParam);
    this.loadRecipe(recipeId);
  }

  recipeFileUrl(): string {
    const r = this.recipe();
    if (!r) {
      return '#';
    }
    return this.recipesApi.buildRecipeFileUrl(r.id);
  }

  recipePdfUrl(): string {
    const r = this.recipe();
    if (!r) {
      return '#';
    }
    return this.recipesApi.buildRecipePdfUrl(r.id);
  }

  private loadRecipe(recipeId: number): void {
    this.loading.set(true);
    this.recipesApi.getRecipe(recipeId).subscribe({
      next: (recipe) => {
        this.recipe.set(recipe);
        this.commentsApi.listByRecipe(recipe.id).subscribe({
          next: (comments) => {
            this.comments.set(comments);
          },
          error: () => {
            this.message.set('Impossible de charger les commentaires');
            this.loading.set(false);
          },
          complete: () => {
            this.loading.set(false);
          }
        });
      },
      error: () => {
        this.message.set('Recette introuvable');
        this.loading.set(false);
      }
    });
  }
}
