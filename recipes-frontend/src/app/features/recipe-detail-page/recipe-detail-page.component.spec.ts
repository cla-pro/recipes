import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';

import { RecipeComment } from '../../core/models/comment.model';
import { Recipe } from '../../core/models/recipe.model';
import { CommentsApiService } from '../../core/services/comments-api.service';
import { RecipesApiService } from '../../core/services/recipes-api.service';
import { RecipeDetailPageComponent } from './recipe-detail-page.component';

describe('RecipeDetailPageComponent', () => {
  function createActivatedRoute(id: string | null, query: string | null): ActivatedRoute {
    return {
      snapshot: {
        paramMap: convertToParamMap({ id }),
        queryParamMap: convertToParamMap({ query }),
      },
    } as ActivatedRoute;
  }

  function setup(options: {
    id: string | null;
    query: string | null;
    recipeResult: Recipe | Error;
    commentsResult: RecipeComment[] | Error;
  }): {
    fixture: ComponentFixture<RecipeDetailPageComponent>;
    component: RecipeDetailPageComponent;
    recipesApi: {
      getRecipe: ReturnType<typeof vi.fn>;
      buildRecipeFileUrl: ReturnType<typeof vi.fn>;
      buildRecipePdfUrl: ReturnType<typeof vi.fn>;
    };
    commentsApi: {
      listByRecipe: ReturnType<typeof vi.fn>;
    };
    router: {
      navigate: ReturnType<typeof vi.fn>;
    };
  } {
    const recipesApi = {
      getRecipe: vi.fn(),
      buildRecipeFileUrl: vi.fn((recipeId: number) => `https://api.test/recipes/file/${recipeId}`),
      buildRecipePdfUrl: vi.fn((recipeId: number) => `https://api.test/recipes/pdf/${recipeId}`),
    };
    const commentsApi = {
      listByRecipe: vi.fn(),
    };
    const router = {
      navigate: vi.fn().mockResolvedValue(true),
    };

    if (options.recipeResult instanceof Error) {
      recipesApi.getRecipe.mockReturnValue(throwError(() => options.recipeResult));
    } else {
      recipesApi.getRecipe.mockReturnValue(of(options.recipeResult));
    }

    if (options.commentsResult instanceof Error) {
      commentsApi.listByRecipe.mockReturnValue(throwError(() => options.commentsResult));
    } else {
      commentsApi.listByRecipe.mockReturnValue(of(options.commentsResult));
    }

    TestBed.configureTestingModule({
      imports: [RecipeDetailPageComponent],
      providers: [
        { provide: ActivatedRoute, useValue: createActivatedRoute(options.id, options.query) },
        { provide: Router, useValue: router },
        { provide: RecipesApiService, useValue: recipesApi },
        { provide: CommentsApiService, useValue: commentsApi },
      ],
    });

    const fixture = TestBed.createComponent(RecipeDetailPageComponent);
    fixture.detectChanges();

    return { fixture, component: fixture.componentInstance, recipesApi, commentsApi, router };
  }

  it('navigates to search when recipe id is missing', () => {
    const { component, recipesApi, commentsApi, router } = setup({
      id: null,
      query: 'carrot',
      recipeResult: new Error('should not be called'),
      commentsResult: [],
    });

    expect(component.query).toBe('carrot');
    expect(router.navigate).toHaveBeenCalledWith(['/search']);
    expect(recipesApi.getRecipe).not.toHaveBeenCalled();
    expect(commentsApi.listByRecipe).not.toHaveBeenCalled();
  });

  it('loads recipe and comments on init', () => {
    const recipe: Recipe = { id: 5, name: 'Curry', tags: ['spicy'] };
    const comments: RecipeComment[] = [{ id: 1, content: 'Great', recipeId: 5 }];
    const { component, recipesApi, commentsApi } = setup({
      id: '5',
      query: 'curry',
      recipeResult: recipe,
      commentsResult: comments,
    });

    expect(component.query).toBe('curry');
    expect(recipesApi.getRecipe).toHaveBeenCalledWith(5);
    expect(commentsApi.listByRecipe).toHaveBeenCalledWith(5);
    expect(component.recipe()).toEqual(recipe);
    expect(component.comments()).toEqual(comments);
    expect(component.loading()).toBe(false);
    expect(component.message()).toBe('');
  });

  it('sets message when recipe loading fails', () => {
    const { component, recipesApi, commentsApi } = setup({
      id: '9',
      query: null,
      recipeResult: new Error('recipe not found'),
      commentsResult: [],
    });

    expect(recipesApi.getRecipe).toHaveBeenCalledWith(9);
    expect(commentsApi.listByRecipe).not.toHaveBeenCalled();
    expect(component.loading()).toBe(false);
    expect(component.message()).toBe('Recette introuvable');
  });

  it('sets message when comments loading fails', () => {
    const recipe: Recipe = { id: 3, name: 'Soup', tags: [] };
    const { component } = setup({
      id: '3',
      query: '',
      recipeResult: recipe,
      commentsResult: new Error('comments failed'),
    });

    expect(component.recipe()).toEqual(recipe);
    expect(component.loading()).toBe(false);
    expect(component.message()).toBe('Impossible de charger les commentaires');
  });

  it('returns # urls when no recipe is loaded', () => {
    const { component } = setup({
      id: null,
      query: null,
      recipeResult: new Error('should not be called'),
      commentsResult: [],
    });

    expect(component.recipeFileUrl()).toBe('#');
    expect(component.recipePdfUrl()).toBe('#');
  });

  it('builds file and pdf urls from recipe id', () => {
    const recipe: Recipe = { id: 12, name: 'Quiche', tags: ['savory'] };
    const { component, recipesApi } = setup({
      id: '12',
      query: null,
      recipeResult: recipe,
      commentsResult: [],
    });

    expect(component.recipeFileUrl()).toBe('https://api.test/recipes/file/12');
    expect(component.recipePdfUrl()).toBe('https://api.test/recipes/pdf/12');
    expect(recipesApi.buildRecipeFileUrl).toHaveBeenCalledWith(12);
    expect(recipesApi.buildRecipePdfUrl).toHaveBeenCalledWith(12);
  });

  it('does not render recipe detail section when recipe is missing', () => {
    const noRecipe = setup({
      id: '9',
      query: null,
      recipeResult: new Error('recipe not found'),
      commentsResult: [],
    });
    const element = noRecipe.fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.recipe-detail')).toBeNull();
    expect(element.querySelector('h3')).toBeNull();
    expect(element.textContent).not.toContain('No comments yet.');

    const message = element.querySelector('.message');
    expect(message).not.toBeNull();
    expect(message?.textContent).toContain('Recette introuvable');
  });

  it('renders recipe detail section when recipe exists', () => {
    const recipe: Recipe = { id: 5, name: 'Curry', tags: ['spicy'] };
    const withRecipe = setup({
      id: '5',
      query: null,
      recipeResult: recipe,
      commentsResult: [],
    });
    const element = withRecipe.fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.recipe-detail')).not.toBeNull();
    expect(element.querySelector('.message')).toBeNull();
  });
});
