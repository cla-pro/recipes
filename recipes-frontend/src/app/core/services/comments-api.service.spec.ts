import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { RecipeComment, UpsertCommentRequest } from '../models/comment.model';
import { API_BASE_URL } from '../tokens/api-base-url.token';
import { CommentsApiService } from './comments-api.service';

describe('CommentsApiService', () => {
  let service: CommentsApiService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CommentsApiService,
        { provide: API_BASE_URL, useValue: 'https://api.test' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(CommentsApiService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('lists comments by recipe id', () => {
    const expected: RecipeComment[] = [
      { id: 1, content: 'Nice recipe', recipeId: 42 },
      { id: 2, content: 'Will try this', recipeId: 42 },
    ];

    service.listByRecipe(42).subscribe((comments) => {
      expect(comments).toEqual(expected);
    });

    const request = httpTestingController.expectOne((req) => {
      return req.method === 'GET'
        && req.url === 'https://api.test/comments'
        && req.params.get('recipe_id') === '42';
    });
    request.flush(expected);
  });

  it('creates a comment', () => {
    const payload: UpsertCommentRequest = { content: 'Looks good', recipeId: 7 };
    const expected: RecipeComment = { id: 10, content: 'Looks good', recipeId: 7 };

    service.createComment(payload).subscribe((comment) => {
      expect(comment).toEqual(expected);
    });

    const request = httpTestingController.expectOne('https://api.test/comments');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush(expected);
  });

  it('updates a comment', () => {
    const payload: UpsertCommentRequest = { content: 'Updated text', recipeId: 7 };
    const expected: RecipeComment = { id: 3, content: 'Updated text', recipeId: 7 };

    service.updateComment(3, payload).subscribe((comment) => {
      expect(comment).toEqual(expected);
    });

    const request = httpTestingController.expectOne('https://api.test/comments/3');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(payload);
    request.flush(expected);
  });

  it('deletes a comment', () => {
    let wasCalled = false;

    service.deleteComment(8).subscribe(() => {
      wasCalled = true;
    });

    const request = httpTestingController.expectOne('https://api.test/comments/8');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    expect(wasCalled).toBe(true);
  });
});
