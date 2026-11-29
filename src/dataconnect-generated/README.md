# Generated TypeScript README
This README will guide you through the process of using the generated JavaScript SDK package for the connector `example`. It will also provide examples on how to use your generated SDK to call your Data Connect queries and mutations.

**If you're looking for the `React README`, you can find it at [`dataconnect-generated/react/README.md`](./react/README.md)**

***NOTE:** This README is generated alongside the generated SDK. If you make changes to this file, they will be overwritten when the SDK is regenerated.*

# Table of Contents
- [**Overview**](#generated-javascript-readme)
- [**Accessing the connector**](#accessing-the-connector)
  - [*Connecting to the local Emulator*](#connecting-to-the-local-emulator)
- [**Queries**](#queries)
  - [*GetCategory*](#getcategory)
  - [*ListArticles*](#listarticles)
  - [*ListLessons*](#listlessons)
  - [*ListExercises*](#listexercises)
  - [*MyProgress*](#myprogress)
- [**Mutations**](#mutations)
  - [*CreateCategory*](#createcategory)
  - [*CreateArticle*](#createarticle)
  - [*CreateLesson*](#createlesson)
  - [*CreateExercise*](#createexercise)
  - [*CreateProgress*](#createprogress)
  - [*UpdateCategory*](#updatecategory)
  - [*UpdateArticle*](#updatearticle)
  - [*UpdateLesson*](#updatelesson)
  - [*UpdateExercise*](#updateexercise)
  - [*UpdateProgress*](#updateprogress)
  - [*DeleteCategory*](#deletecategory)
  - [*DeleteArticle*](#deletearticle)
  - [*DeleteLesson*](#deletelesson)
  - [*DeleteExercise*](#deleteexercise)
  - [*DeleteProgress*](#deleteprogress)

# Accessing the connector
A connector is a collection of Queries and Mutations. One SDK is generated for each connector - this SDK is generated for the connector `example`. You can find more information about connectors in the [Data Connect documentation](https://firebase.google.com/docs/data-connect#how-does).

You can use this generated SDK by importing from the package `@dataconnect/generated` as shown below. Both CommonJS and ESM imports are supported.

You can also follow the instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#set-client).

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@dataconnect/generated';

const dataConnect = getDataConnect(connectorConfig);
```

## Connecting to the local Emulator
By default, the connector will connect to the production service.

To connect to the emulator, you can use the following code.
You can also follow the emulator instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#instrument-clients).

```typescript
import { connectDataConnectEmulator, getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@dataconnect/generated';

const dataConnect = getDataConnect(connectorConfig);
connectDataConnectEmulator(dataConnect, 'localhost', 9399);
```

After it's initialized, you can call your Data Connect [queries](#queries) and [mutations](#mutations) from your generated SDK.

# Queries

There are two ways to execute a Data Connect Query using the generated Web SDK:
- Using a Query Reference function, which returns a `QueryRef`
  - The `QueryRef` can be used as an argument to `executeQuery()`, which will execute the Query and return a `QueryPromise`
- Using an action shortcut function, which returns a `QueryPromise`
  - Calling the action shortcut function will execute the Query and return a `QueryPromise`

The following is true for both the action shortcut function and the `QueryRef` function:
- The `QueryPromise` returned will resolve to the result of the Query once it has finished executing
- If the Query accepts arguments, both the action shortcut function and the `QueryRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Query
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `example` connector's generated functions to execute each query. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-queries).

## GetCategory
You can execute the `GetCategory` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getCategory(vars: GetCategoryVariables, options?: ExecuteQueryOptions): QueryPromise<GetCategoryData, GetCategoryVariables>;

interface GetCategoryRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetCategoryVariables): QueryRef<GetCategoryData, GetCategoryVariables>;
}
export const getCategoryRef: GetCategoryRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getCategory(dc: DataConnect, vars: GetCategoryVariables, options?: ExecuteQueryOptions): QueryPromise<GetCategoryData, GetCategoryVariables>;

interface GetCategoryRef {
  ...
  (dc: DataConnect, vars: GetCategoryVariables): QueryRef<GetCategoryData, GetCategoryVariables>;
}
export const getCategoryRef: GetCategoryRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getCategoryRef:
```typescript
const name = getCategoryRef.operationName;
console.log(name);
```

### Variables
The `GetCategory` query requires an argument of type `GetCategoryVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetCategoryVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetCategory` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetCategoryData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetCategoryData {
  category?: {
    name: string;
    description?: string | null;
  };
}
```
### Using `GetCategory`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getCategory, GetCategoryVariables } from '@dataconnect/generated';

// The `GetCategory` query requires an argument of type `GetCategoryVariables`:
const getCategoryVars: GetCategoryVariables = {
  id: ..., 
};

// Call the `getCategory()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getCategory(getCategoryVars);
// Variables can be defined inline as well.
const { data } = await getCategory({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getCategory(dataConnect, getCategoryVars);

console.log(data.category);

// Or, you can use the `Promise` API.
getCategory(getCategoryVars).then((response) => {
  const data = response.data;
  console.log(data.category);
});
```

### Using `GetCategory`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getCategoryRef, GetCategoryVariables } from '@dataconnect/generated';

// The `GetCategory` query requires an argument of type `GetCategoryVariables`:
const getCategoryVars: GetCategoryVariables = {
  id: ..., 
};

// Call the `getCategoryRef()` function to get a reference to the query.
const ref = getCategoryRef(getCategoryVars);
// Variables can be defined inline as well.
const ref = getCategoryRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getCategoryRef(dataConnect, getCategoryVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.category);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.category);
});
```

## ListArticles
You can execute the `ListArticles` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listArticles(options?: ExecuteQueryOptions): QueryPromise<ListArticlesData, undefined>;

interface ListArticlesRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListArticlesData, undefined>;
}
export const listArticlesRef: ListArticlesRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listArticles(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListArticlesData, undefined>;

interface ListArticlesRef {
  ...
  (dc: DataConnect): QueryRef<ListArticlesData, undefined>;
}
export const listArticlesRef: ListArticlesRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listArticlesRef:
```typescript
const name = listArticlesRef.operationName;
console.log(name);
```

### Variables
The `ListArticles` query has no variables.
### Return Type
Recall that executing the `ListArticles` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListArticlesData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListArticlesData {
  articles: ({
    title: string;
    content: string;
  })[];
}
```
### Using `ListArticles`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listArticles } from '@dataconnect/generated';


// Call the `listArticles()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listArticles();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listArticles(dataConnect);

console.log(data.articles);

// Or, you can use the `Promise` API.
listArticles().then((response) => {
  const data = response.data;
  console.log(data.articles);
});
```

### Using `ListArticles`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listArticlesRef } from '@dataconnect/generated';


// Call the `listArticlesRef()` function to get a reference to the query.
const ref = listArticlesRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listArticlesRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.articles);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.articles);
});
```

## ListLessons
You can execute the `ListLessons` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listLessons(options?: ExecuteQueryOptions): QueryPromise<ListLessonsData, undefined>;

interface ListLessonsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListLessonsData, undefined>;
}
export const listLessonsRef: ListLessonsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listLessons(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListLessonsData, undefined>;

interface ListLessonsRef {
  ...
  (dc: DataConnect): QueryRef<ListLessonsData, undefined>;
}
export const listLessonsRef: ListLessonsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listLessonsRef:
```typescript
const name = listLessonsRef.operationName;
console.log(name);
```

### Variables
The `ListLessons` query has no variables.
### Return Type
Recall that executing the `ListLessons` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListLessonsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListLessonsData {
  lessons: ({
    title: string;
    content: string;
  })[];
}
```
### Using `ListLessons`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listLessons } from '@dataconnect/generated';


// Call the `listLessons()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listLessons();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listLessons(dataConnect);

console.log(data.lessons);

// Or, you can use the `Promise` API.
listLessons().then((response) => {
  const data = response.data;
  console.log(data.lessons);
});
```

### Using `ListLessons`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listLessonsRef } from '@dataconnect/generated';


// Call the `listLessonsRef()` function to get a reference to the query.
const ref = listLessonsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listLessonsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.lessons);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.lessons);
});
```

## ListExercises
You can execute the `ListExercises` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listExercises(vars: ListExercisesVariables, options?: ExecuteQueryOptions): QueryPromise<ListExercisesData, ListExercisesVariables>;

interface ListExercisesRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: ListExercisesVariables): QueryRef<ListExercisesData, ListExercisesVariables>;
}
export const listExercisesRef: ListExercisesRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listExercises(dc: DataConnect, vars: ListExercisesVariables, options?: ExecuteQueryOptions): QueryPromise<ListExercisesData, ListExercisesVariables>;

interface ListExercisesRef {
  ...
  (dc: DataConnect, vars: ListExercisesVariables): QueryRef<ListExercisesData, ListExercisesVariables>;
}
export const listExercisesRef: ListExercisesRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listExercisesRef:
```typescript
const name = listExercisesRef.operationName;
console.log(name);
```

### Variables
The `ListExercises` query requires an argument of type `ListExercisesVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface ListExercisesVariables {
  lessonId: UUIDString;
}
```
### Return Type
Recall that executing the `ListExercises` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListExercisesData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListExercisesData {
  exercises: ({
    question: string;
    correctAnswer: string;
  })[];
}
```
### Using `ListExercises`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listExercises, ListExercisesVariables } from '@dataconnect/generated';

// The `ListExercises` query requires an argument of type `ListExercisesVariables`:
const listExercisesVars: ListExercisesVariables = {
  lessonId: ..., 
};

// Call the `listExercises()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listExercises(listExercisesVars);
// Variables can be defined inline as well.
const { data } = await listExercises({ lessonId: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listExercises(dataConnect, listExercisesVars);

console.log(data.exercises);

// Or, you can use the `Promise` API.
listExercises(listExercisesVars).then((response) => {
  const data = response.data;
  console.log(data.exercises);
});
```

### Using `ListExercises`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listExercisesRef, ListExercisesVariables } from '@dataconnect/generated';

// The `ListExercises` query requires an argument of type `ListExercisesVariables`:
const listExercisesVars: ListExercisesVariables = {
  lessonId: ..., 
};

// Call the `listExercisesRef()` function to get a reference to the query.
const ref = listExercisesRef(listExercisesVars);
// Variables can be defined inline as well.
const ref = listExercisesRef({ lessonId: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listExercisesRef(dataConnect, listExercisesVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.exercises);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.exercises);
});
```

## MyProgress
You can execute the `MyProgress` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
myProgress(options?: ExecuteQueryOptions): QueryPromise<MyProgressData, undefined>;

interface MyProgressRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<MyProgressData, undefined>;
}
export const myProgressRef: MyProgressRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
myProgress(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<MyProgressData, undefined>;

interface MyProgressRef {
  ...
  (dc: DataConnect): QueryRef<MyProgressData, undefined>;
}
export const myProgressRef: MyProgressRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the myProgressRef:
```typescript
const name = myProgressRef.operationName;
console.log(name);
```

### Variables
The `MyProgress` query has no variables.
### Return Type
Recall that executing the `MyProgress` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `MyProgressData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface MyProgressData {
  userProgresses: ({
    score?: number | null;
    isCompleted: boolean;
    lesson: {
      title: string;
    };
  })[];
}
```
### Using `MyProgress`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, myProgress } from '@dataconnect/generated';


// Call the `myProgress()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await myProgress();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await myProgress(dataConnect);

console.log(data.userProgresses);

// Or, you can use the `Promise` API.
myProgress().then((response) => {
  const data = response.data;
  console.log(data.userProgresses);
});
```

### Using `MyProgress`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, myProgressRef } from '@dataconnect/generated';


// Call the `myProgressRef()` function to get a reference to the query.
const ref = myProgressRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = myProgressRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.userProgresses);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.userProgresses);
});
```

# Mutations

There are two ways to execute a Data Connect Mutation using the generated Web SDK:
- Using a Mutation Reference function, which returns a `MutationRef`
  - The `MutationRef` can be used as an argument to `executeMutation()`, which will execute the Mutation and return a `MutationPromise`
- Using an action shortcut function, which returns a `MutationPromise`
  - Calling the action shortcut function will execute the Mutation and return a `MutationPromise`

The following is true for both the action shortcut function and the `MutationRef` function:
- The `MutationPromise` returned will resolve to the result of the Mutation once it has finished executing
- If the Mutation accepts arguments, both the action shortcut function and the `MutationRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Mutation
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `example` connector's generated functions to execute each mutation. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-mutations).

## CreateCategory
You can execute the `CreateCategory` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createCategory(): MutationPromise<CreateCategoryData, undefined>;

interface CreateCategoryRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<CreateCategoryData, undefined>;
}
export const createCategoryRef: CreateCategoryRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createCategory(dc: DataConnect): MutationPromise<CreateCategoryData, undefined>;

interface CreateCategoryRef {
  ...
  (dc: DataConnect): MutationRef<CreateCategoryData, undefined>;
}
export const createCategoryRef: CreateCategoryRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createCategoryRef:
```typescript
const name = createCategoryRef.operationName;
console.log(name);
```

### Variables
The `CreateCategory` mutation has no variables.
### Return Type
Recall that executing the `CreateCategory` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateCategoryData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateCategoryData {
  category_insert: Category_Key;
}
```
### Using `CreateCategory`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createCategory } from '@dataconnect/generated';


// Call the `createCategory()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createCategory();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createCategory(dataConnect);

console.log(data.category_insert);

// Or, you can use the `Promise` API.
createCategory().then((response) => {
  const data = response.data;
  console.log(data.category_insert);
});
```

### Using `CreateCategory`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createCategoryRef } from '@dataconnect/generated';


// Call the `createCategoryRef()` function to get a reference to the mutation.
const ref = createCategoryRef();

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createCategoryRef(dataConnect);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.category_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.category_insert);
});
```

## CreateArticle
You can execute the `CreateArticle` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createArticle(vars: CreateArticleVariables): MutationPromise<CreateArticleData, CreateArticleVariables>;

interface CreateArticleRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateArticleVariables): MutationRef<CreateArticleData, CreateArticleVariables>;
}
export const createArticleRef: CreateArticleRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createArticle(dc: DataConnect, vars: CreateArticleVariables): MutationPromise<CreateArticleData, CreateArticleVariables>;

interface CreateArticleRef {
  ...
  (dc: DataConnect, vars: CreateArticleVariables): MutationRef<CreateArticleData, CreateArticleVariables>;
}
export const createArticleRef: CreateArticleRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createArticleRef:
```typescript
const name = createArticleRef.operationName;
console.log(name);
```

### Variables
The `CreateArticle` mutation requires an argument of type `CreateArticleVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateArticleVariables {
  categoryId: UUIDString;
  title: string;
  content: string;
  audio: string;
  image: string;
}
```
### Return Type
Recall that executing the `CreateArticle` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateArticleData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateArticleData {
  article_insert: Article_Key;
}
```
### Using `CreateArticle`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createArticle, CreateArticleVariables } from '@dataconnect/generated';

// The `CreateArticle` mutation requires an argument of type `CreateArticleVariables`:
const createArticleVars: CreateArticleVariables = {
  categoryId: ..., 
  title: ..., 
  content: ..., 
  audio: ..., 
  image: ..., 
};

// Call the `createArticle()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createArticle(createArticleVars);
// Variables can be defined inline as well.
const { data } = await createArticle({ categoryId: ..., title: ..., content: ..., audio: ..., image: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createArticle(dataConnect, createArticleVars);

console.log(data.article_insert);

// Or, you can use the `Promise` API.
createArticle(createArticleVars).then((response) => {
  const data = response.data;
  console.log(data.article_insert);
});
```

### Using `CreateArticle`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createArticleRef, CreateArticleVariables } from '@dataconnect/generated';

// The `CreateArticle` mutation requires an argument of type `CreateArticleVariables`:
const createArticleVars: CreateArticleVariables = {
  categoryId: ..., 
  title: ..., 
  content: ..., 
  audio: ..., 
  image: ..., 
};

// Call the `createArticleRef()` function to get a reference to the mutation.
const ref = createArticleRef(createArticleVars);
// Variables can be defined inline as well.
const ref = createArticleRef({ categoryId: ..., title: ..., content: ..., audio: ..., image: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createArticleRef(dataConnect, createArticleVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.article_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.article_insert);
});
```

## CreateLesson
You can execute the `CreateLesson` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createLesson(vars: CreateLessonVariables): MutationPromise<CreateLessonData, CreateLessonVariables>;

interface CreateLessonRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateLessonVariables): MutationRef<CreateLessonData, CreateLessonVariables>;
}
export const createLessonRef: CreateLessonRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createLesson(dc: DataConnect, vars: CreateLessonVariables): MutationPromise<CreateLessonData, CreateLessonVariables>;

interface CreateLessonRef {
  ...
  (dc: DataConnect, vars: CreateLessonVariables): MutationRef<CreateLessonData, CreateLessonVariables>;
}
export const createLessonRef: CreateLessonRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createLessonRef:
```typescript
const name = createLessonRef.operationName;
console.log(name);
```

### Variables
The `CreateLesson` mutation requires an argument of type `CreateLessonVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateLessonVariables {
  title: string;
  content: string;
  order?: number | null;
}
```
### Return Type
Recall that executing the `CreateLesson` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateLessonData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateLessonData {
  lesson_insert: Lesson_Key;
}
```
### Using `CreateLesson`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createLesson, CreateLessonVariables } from '@dataconnect/generated';

// The `CreateLesson` mutation requires an argument of type `CreateLessonVariables`:
const createLessonVars: CreateLessonVariables = {
  title: ..., 
  content: ..., 
  order: ..., // optional
};

// Call the `createLesson()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createLesson(createLessonVars);
// Variables can be defined inline as well.
const { data } = await createLesson({ title: ..., content: ..., order: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createLesson(dataConnect, createLessonVars);

console.log(data.lesson_insert);

// Or, you can use the `Promise` API.
createLesson(createLessonVars).then((response) => {
  const data = response.data;
  console.log(data.lesson_insert);
});
```

### Using `CreateLesson`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createLessonRef, CreateLessonVariables } from '@dataconnect/generated';

// The `CreateLesson` mutation requires an argument of type `CreateLessonVariables`:
const createLessonVars: CreateLessonVariables = {
  title: ..., 
  content: ..., 
  order: ..., // optional
};

// Call the `createLessonRef()` function to get a reference to the mutation.
const ref = createLessonRef(createLessonVars);
// Variables can be defined inline as well.
const ref = createLessonRef({ title: ..., content: ..., order: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createLessonRef(dataConnect, createLessonVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.lesson_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.lesson_insert);
});
```

## CreateExercise
You can execute the `CreateExercise` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createExercise(vars: CreateExerciseVariables): MutationPromise<CreateExerciseData, CreateExerciseVariables>;

interface CreateExerciseRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateExerciseVariables): MutationRef<CreateExerciseData, CreateExerciseVariables>;
}
export const createExerciseRef: CreateExerciseRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createExercise(dc: DataConnect, vars: CreateExerciseVariables): MutationPromise<CreateExerciseData, CreateExerciseVariables>;

interface CreateExerciseRef {
  ...
  (dc: DataConnect, vars: CreateExerciseVariables): MutationRef<CreateExerciseData, CreateExerciseVariables>;
}
export const createExerciseRef: CreateExerciseRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createExerciseRef:
```typescript
const name = createExerciseRef.operationName;
console.log(name);
```

### Variables
The `CreateExercise` mutation requires an argument of type `CreateExerciseVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateExerciseVariables {
  lessonId: UUIDString;
  question: string;
  answer: string;
  type: string;
}
```
### Return Type
Recall that executing the `CreateExercise` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateExerciseData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateExerciseData {
  exercise_insert: Exercise_Key;
}
```
### Using `CreateExercise`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createExercise, CreateExerciseVariables } from '@dataconnect/generated';

// The `CreateExercise` mutation requires an argument of type `CreateExerciseVariables`:
const createExerciseVars: CreateExerciseVariables = {
  lessonId: ..., 
  question: ..., 
  answer: ..., 
  type: ..., 
};

// Call the `createExercise()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createExercise(createExerciseVars);
// Variables can be defined inline as well.
const { data } = await createExercise({ lessonId: ..., question: ..., answer: ..., type: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createExercise(dataConnect, createExerciseVars);

console.log(data.exercise_insert);

// Or, you can use the `Promise` API.
createExercise(createExerciseVars).then((response) => {
  const data = response.data;
  console.log(data.exercise_insert);
});
```

### Using `CreateExercise`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createExerciseRef, CreateExerciseVariables } from '@dataconnect/generated';

// The `CreateExercise` mutation requires an argument of type `CreateExerciseVariables`:
const createExerciseVars: CreateExerciseVariables = {
  lessonId: ..., 
  question: ..., 
  answer: ..., 
  type: ..., 
};

// Call the `createExerciseRef()` function to get a reference to the mutation.
const ref = createExerciseRef(createExerciseVars);
// Variables can be defined inline as well.
const ref = createExerciseRef({ lessonId: ..., question: ..., answer: ..., type: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createExerciseRef(dataConnect, createExerciseVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.exercise_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.exercise_insert);
});
```

## CreateProgress
You can execute the `CreateProgress` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createProgress(vars: CreateProgressVariables): MutationPromise<CreateProgressData, CreateProgressVariables>;

interface CreateProgressRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateProgressVariables): MutationRef<CreateProgressData, CreateProgressVariables>;
}
export const createProgressRef: CreateProgressRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createProgress(dc: DataConnect, vars: CreateProgressVariables): MutationPromise<CreateProgressData, CreateProgressVariables>;

interface CreateProgressRef {
  ...
  (dc: DataConnect, vars: CreateProgressVariables): MutationRef<CreateProgressData, CreateProgressVariables>;
}
export const createProgressRef: CreateProgressRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createProgressRef:
```typescript
const name = createProgressRef.operationName;
console.log(name);
```

### Variables
The `CreateProgress` mutation requires an argument of type `CreateProgressVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateProgressVariables {
  lessonId: UUIDString;
  score?: number | null;
}
```
### Return Type
Recall that executing the `CreateProgress` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateProgressData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateProgressData {
  userProgress_insert: UserProgress_Key;
}
```
### Using `CreateProgress`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createProgress, CreateProgressVariables } from '@dataconnect/generated';

// The `CreateProgress` mutation requires an argument of type `CreateProgressVariables`:
const createProgressVars: CreateProgressVariables = {
  lessonId: ..., 
  score: ..., // optional
};

// Call the `createProgress()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createProgress(createProgressVars);
// Variables can be defined inline as well.
const { data } = await createProgress({ lessonId: ..., score: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createProgress(dataConnect, createProgressVars);

console.log(data.userProgress_insert);

// Or, you can use the `Promise` API.
createProgress(createProgressVars).then((response) => {
  const data = response.data;
  console.log(data.userProgress_insert);
});
```

### Using `CreateProgress`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createProgressRef, CreateProgressVariables } from '@dataconnect/generated';

// The `CreateProgress` mutation requires an argument of type `CreateProgressVariables`:
const createProgressVars: CreateProgressVariables = {
  lessonId: ..., 
  score: ..., // optional
};

// Call the `createProgressRef()` function to get a reference to the mutation.
const ref = createProgressRef(createProgressVars);
// Variables can be defined inline as well.
const ref = createProgressRef({ lessonId: ..., score: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createProgressRef(dataConnect, createProgressVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.userProgress_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.userProgress_insert);
});
```

## UpdateCategory
You can execute the `UpdateCategory` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateCategory(vars: UpdateCategoryVariables): MutationPromise<UpdateCategoryData, UpdateCategoryVariables>;

interface UpdateCategoryRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateCategoryVariables): MutationRef<UpdateCategoryData, UpdateCategoryVariables>;
}
export const updateCategoryRef: UpdateCategoryRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateCategory(dc: DataConnect, vars: UpdateCategoryVariables): MutationPromise<UpdateCategoryData, UpdateCategoryVariables>;

interface UpdateCategoryRef {
  ...
  (dc: DataConnect, vars: UpdateCategoryVariables): MutationRef<UpdateCategoryData, UpdateCategoryVariables>;
}
export const updateCategoryRef: UpdateCategoryRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateCategoryRef:
```typescript
const name = updateCategoryRef.operationName;
console.log(name);
```

### Variables
The `UpdateCategory` mutation requires an argument of type `UpdateCategoryVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateCategoryVariables {
  id: UUIDString;
  name: string;
}
```
### Return Type
Recall that executing the `UpdateCategory` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateCategoryData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateCategoryData {
  category_update?: Category_Key | null;
}
```
### Using `UpdateCategory`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateCategory, UpdateCategoryVariables } from '@dataconnect/generated';

// The `UpdateCategory` mutation requires an argument of type `UpdateCategoryVariables`:
const updateCategoryVars: UpdateCategoryVariables = {
  id: ..., 
  name: ..., 
};

// Call the `updateCategory()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateCategory(updateCategoryVars);
// Variables can be defined inline as well.
const { data } = await updateCategory({ id: ..., name: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateCategory(dataConnect, updateCategoryVars);

console.log(data.category_update);

// Or, you can use the `Promise` API.
updateCategory(updateCategoryVars).then((response) => {
  const data = response.data;
  console.log(data.category_update);
});
```

### Using `UpdateCategory`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateCategoryRef, UpdateCategoryVariables } from '@dataconnect/generated';

// The `UpdateCategory` mutation requires an argument of type `UpdateCategoryVariables`:
const updateCategoryVars: UpdateCategoryVariables = {
  id: ..., 
  name: ..., 
};

// Call the `updateCategoryRef()` function to get a reference to the mutation.
const ref = updateCategoryRef(updateCategoryVars);
// Variables can be defined inline as well.
const ref = updateCategoryRef({ id: ..., name: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateCategoryRef(dataConnect, updateCategoryVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.category_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.category_update);
});
```

## UpdateArticle
You can execute the `UpdateArticle` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateArticle(vars: UpdateArticleVariables): MutationPromise<UpdateArticleData, UpdateArticleVariables>;

interface UpdateArticleRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateArticleVariables): MutationRef<UpdateArticleData, UpdateArticleVariables>;
}
export const updateArticleRef: UpdateArticleRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateArticle(dc: DataConnect, vars: UpdateArticleVariables): MutationPromise<UpdateArticleData, UpdateArticleVariables>;

interface UpdateArticleRef {
  ...
  (dc: DataConnect, vars: UpdateArticleVariables): MutationRef<UpdateArticleData, UpdateArticleVariables>;
}
export const updateArticleRef: UpdateArticleRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateArticleRef:
```typescript
const name = updateArticleRef.operationName;
console.log(name);
```

### Variables
The `UpdateArticle` mutation requires an argument of type `UpdateArticleVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateArticleVariables {
  id: UUIDString;
  title: string;
}
```
### Return Type
Recall that executing the `UpdateArticle` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateArticleData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateArticleData {
  article_update?: Article_Key | null;
}
```
### Using `UpdateArticle`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateArticle, UpdateArticleVariables } from '@dataconnect/generated';

// The `UpdateArticle` mutation requires an argument of type `UpdateArticleVariables`:
const updateArticleVars: UpdateArticleVariables = {
  id: ..., 
  title: ..., 
};

// Call the `updateArticle()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateArticle(updateArticleVars);
// Variables can be defined inline as well.
const { data } = await updateArticle({ id: ..., title: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateArticle(dataConnect, updateArticleVars);

console.log(data.article_update);

// Or, you can use the `Promise` API.
updateArticle(updateArticleVars).then((response) => {
  const data = response.data;
  console.log(data.article_update);
});
```

### Using `UpdateArticle`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateArticleRef, UpdateArticleVariables } from '@dataconnect/generated';

// The `UpdateArticle` mutation requires an argument of type `UpdateArticleVariables`:
const updateArticleVars: UpdateArticleVariables = {
  id: ..., 
  title: ..., 
};

// Call the `updateArticleRef()` function to get a reference to the mutation.
const ref = updateArticleRef(updateArticleVars);
// Variables can be defined inline as well.
const ref = updateArticleRef({ id: ..., title: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateArticleRef(dataConnect, updateArticleVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.article_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.article_update);
});
```

## UpdateLesson
You can execute the `UpdateLesson` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateLesson(vars: UpdateLessonVariables): MutationPromise<UpdateLessonData, UpdateLessonVariables>;

interface UpdateLessonRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateLessonVariables): MutationRef<UpdateLessonData, UpdateLessonVariables>;
}
export const updateLessonRef: UpdateLessonRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateLesson(dc: DataConnect, vars: UpdateLessonVariables): MutationPromise<UpdateLessonData, UpdateLessonVariables>;

interface UpdateLessonRef {
  ...
  (dc: DataConnect, vars: UpdateLessonVariables): MutationRef<UpdateLessonData, UpdateLessonVariables>;
}
export const updateLessonRef: UpdateLessonRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateLessonRef:
```typescript
const name = updateLessonRef.operationName;
console.log(name);
```

### Variables
The `UpdateLesson` mutation requires an argument of type `UpdateLessonVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateLessonVariables {
  id: UUIDString;
  title: string;
}
```
### Return Type
Recall that executing the `UpdateLesson` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateLessonData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateLessonData {
  lesson_update?: Lesson_Key | null;
}
```
### Using `UpdateLesson`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateLesson, UpdateLessonVariables } from '@dataconnect/generated';

// The `UpdateLesson` mutation requires an argument of type `UpdateLessonVariables`:
const updateLessonVars: UpdateLessonVariables = {
  id: ..., 
  title: ..., 
};

// Call the `updateLesson()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateLesson(updateLessonVars);
// Variables can be defined inline as well.
const { data } = await updateLesson({ id: ..., title: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateLesson(dataConnect, updateLessonVars);

console.log(data.lesson_update);

// Or, you can use the `Promise` API.
updateLesson(updateLessonVars).then((response) => {
  const data = response.data;
  console.log(data.lesson_update);
});
```

### Using `UpdateLesson`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateLessonRef, UpdateLessonVariables } from '@dataconnect/generated';

// The `UpdateLesson` mutation requires an argument of type `UpdateLessonVariables`:
const updateLessonVars: UpdateLessonVariables = {
  id: ..., 
  title: ..., 
};

// Call the `updateLessonRef()` function to get a reference to the mutation.
const ref = updateLessonRef(updateLessonVars);
// Variables can be defined inline as well.
const ref = updateLessonRef({ id: ..., title: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateLessonRef(dataConnect, updateLessonVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.lesson_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.lesson_update);
});
```

## UpdateExercise
You can execute the `UpdateExercise` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateExercise(vars: UpdateExerciseVariables): MutationPromise<UpdateExerciseData, UpdateExerciseVariables>;

interface UpdateExerciseRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateExerciseVariables): MutationRef<UpdateExerciseData, UpdateExerciseVariables>;
}
export const updateExerciseRef: UpdateExerciseRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateExercise(dc: DataConnect, vars: UpdateExerciseVariables): MutationPromise<UpdateExerciseData, UpdateExerciseVariables>;

interface UpdateExerciseRef {
  ...
  (dc: DataConnect, vars: UpdateExerciseVariables): MutationRef<UpdateExerciseData, UpdateExerciseVariables>;
}
export const updateExerciseRef: UpdateExerciseRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateExerciseRef:
```typescript
const name = updateExerciseRef.operationName;
console.log(name);
```

### Variables
The `UpdateExercise` mutation requires an argument of type `UpdateExerciseVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateExerciseVariables {
  id: UUIDString;
  question: string;
}
```
### Return Type
Recall that executing the `UpdateExercise` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateExerciseData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateExerciseData {
  exercise_update?: Exercise_Key | null;
}
```
### Using `UpdateExercise`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateExercise, UpdateExerciseVariables } from '@dataconnect/generated';

// The `UpdateExercise` mutation requires an argument of type `UpdateExerciseVariables`:
const updateExerciseVars: UpdateExerciseVariables = {
  id: ..., 
  question: ..., 
};

// Call the `updateExercise()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateExercise(updateExerciseVars);
// Variables can be defined inline as well.
const { data } = await updateExercise({ id: ..., question: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateExercise(dataConnect, updateExerciseVars);

console.log(data.exercise_update);

// Or, you can use the `Promise` API.
updateExercise(updateExerciseVars).then((response) => {
  const data = response.data;
  console.log(data.exercise_update);
});
```

### Using `UpdateExercise`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateExerciseRef, UpdateExerciseVariables } from '@dataconnect/generated';

// The `UpdateExercise` mutation requires an argument of type `UpdateExerciseVariables`:
const updateExerciseVars: UpdateExerciseVariables = {
  id: ..., 
  question: ..., 
};

// Call the `updateExerciseRef()` function to get a reference to the mutation.
const ref = updateExerciseRef(updateExerciseVars);
// Variables can be defined inline as well.
const ref = updateExerciseRef({ id: ..., question: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateExerciseRef(dataConnect, updateExerciseVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.exercise_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.exercise_update);
});
```

## UpdateProgress
You can execute the `UpdateProgress` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateProgress(vars: UpdateProgressVariables): MutationPromise<UpdateProgressData, UpdateProgressVariables>;

interface UpdateProgressRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateProgressVariables): MutationRef<UpdateProgressData, UpdateProgressVariables>;
}
export const updateProgressRef: UpdateProgressRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateProgress(dc: DataConnect, vars: UpdateProgressVariables): MutationPromise<UpdateProgressData, UpdateProgressVariables>;

interface UpdateProgressRef {
  ...
  (dc: DataConnect, vars: UpdateProgressVariables): MutationRef<UpdateProgressData, UpdateProgressVariables>;
}
export const updateProgressRef: UpdateProgressRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateProgressRef:
```typescript
const name = updateProgressRef.operationName;
console.log(name);
```

### Variables
The `UpdateProgress` mutation requires an argument of type `UpdateProgressVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateProgressVariables {
  id: UUIDString;
  score?: number | null;
}
```
### Return Type
Recall that executing the `UpdateProgress` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateProgressData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateProgressData {
  userProgress_update?: UserProgress_Key | null;
}
```
### Using `UpdateProgress`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateProgress, UpdateProgressVariables } from '@dataconnect/generated';

// The `UpdateProgress` mutation requires an argument of type `UpdateProgressVariables`:
const updateProgressVars: UpdateProgressVariables = {
  id: ..., 
  score: ..., // optional
};

// Call the `updateProgress()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateProgress(updateProgressVars);
// Variables can be defined inline as well.
const { data } = await updateProgress({ id: ..., score: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateProgress(dataConnect, updateProgressVars);

console.log(data.userProgress_update);

// Or, you can use the `Promise` API.
updateProgress(updateProgressVars).then((response) => {
  const data = response.data;
  console.log(data.userProgress_update);
});
```

### Using `UpdateProgress`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateProgressRef, UpdateProgressVariables } from '@dataconnect/generated';

// The `UpdateProgress` mutation requires an argument of type `UpdateProgressVariables`:
const updateProgressVars: UpdateProgressVariables = {
  id: ..., 
  score: ..., // optional
};

// Call the `updateProgressRef()` function to get a reference to the mutation.
const ref = updateProgressRef(updateProgressVars);
// Variables can be defined inline as well.
const ref = updateProgressRef({ id: ..., score: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateProgressRef(dataConnect, updateProgressVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.userProgress_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.userProgress_update);
});
```

## DeleteCategory
You can execute the `DeleteCategory` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteCategory(vars: DeleteCategoryVariables): MutationPromise<DeleteCategoryData, DeleteCategoryVariables>;

interface DeleteCategoryRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteCategoryVariables): MutationRef<DeleteCategoryData, DeleteCategoryVariables>;
}
export const deleteCategoryRef: DeleteCategoryRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteCategory(dc: DataConnect, vars: DeleteCategoryVariables): MutationPromise<DeleteCategoryData, DeleteCategoryVariables>;

interface DeleteCategoryRef {
  ...
  (dc: DataConnect, vars: DeleteCategoryVariables): MutationRef<DeleteCategoryData, DeleteCategoryVariables>;
}
export const deleteCategoryRef: DeleteCategoryRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteCategoryRef:
```typescript
const name = deleteCategoryRef.operationName;
console.log(name);
```

### Variables
The `DeleteCategory` mutation requires an argument of type `DeleteCategoryVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteCategoryVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteCategory` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteCategoryData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteCategoryData {
  category_delete?: Category_Key | null;
}
```
### Using `DeleteCategory`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteCategory, DeleteCategoryVariables } from '@dataconnect/generated';

// The `DeleteCategory` mutation requires an argument of type `DeleteCategoryVariables`:
const deleteCategoryVars: DeleteCategoryVariables = {
  id: ..., 
};

// Call the `deleteCategory()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteCategory(deleteCategoryVars);
// Variables can be defined inline as well.
const { data } = await deleteCategory({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteCategory(dataConnect, deleteCategoryVars);

console.log(data.category_delete);

// Or, you can use the `Promise` API.
deleteCategory(deleteCategoryVars).then((response) => {
  const data = response.data;
  console.log(data.category_delete);
});
```

### Using `DeleteCategory`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteCategoryRef, DeleteCategoryVariables } from '@dataconnect/generated';

// The `DeleteCategory` mutation requires an argument of type `DeleteCategoryVariables`:
const deleteCategoryVars: DeleteCategoryVariables = {
  id: ..., 
};

// Call the `deleteCategoryRef()` function to get a reference to the mutation.
const ref = deleteCategoryRef(deleteCategoryVars);
// Variables can be defined inline as well.
const ref = deleteCategoryRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteCategoryRef(dataConnect, deleteCategoryVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.category_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.category_delete);
});
```

## DeleteArticle
You can execute the `DeleteArticle` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteArticle(vars: DeleteArticleVariables): MutationPromise<DeleteArticleData, DeleteArticleVariables>;

interface DeleteArticleRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteArticleVariables): MutationRef<DeleteArticleData, DeleteArticleVariables>;
}
export const deleteArticleRef: DeleteArticleRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteArticle(dc: DataConnect, vars: DeleteArticleVariables): MutationPromise<DeleteArticleData, DeleteArticleVariables>;

interface DeleteArticleRef {
  ...
  (dc: DataConnect, vars: DeleteArticleVariables): MutationRef<DeleteArticleData, DeleteArticleVariables>;
}
export const deleteArticleRef: DeleteArticleRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteArticleRef:
```typescript
const name = deleteArticleRef.operationName;
console.log(name);
```

### Variables
The `DeleteArticle` mutation requires an argument of type `DeleteArticleVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteArticleVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteArticle` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteArticleData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteArticleData {
  article_delete?: Article_Key | null;
}
```
### Using `DeleteArticle`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteArticle, DeleteArticleVariables } from '@dataconnect/generated';

// The `DeleteArticle` mutation requires an argument of type `DeleteArticleVariables`:
const deleteArticleVars: DeleteArticleVariables = {
  id: ..., 
};

// Call the `deleteArticle()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteArticle(deleteArticleVars);
// Variables can be defined inline as well.
const { data } = await deleteArticle({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteArticle(dataConnect, deleteArticleVars);

console.log(data.article_delete);

// Or, you can use the `Promise` API.
deleteArticle(deleteArticleVars).then((response) => {
  const data = response.data;
  console.log(data.article_delete);
});
```

### Using `DeleteArticle`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteArticleRef, DeleteArticleVariables } from '@dataconnect/generated';

// The `DeleteArticle` mutation requires an argument of type `DeleteArticleVariables`:
const deleteArticleVars: DeleteArticleVariables = {
  id: ..., 
};

// Call the `deleteArticleRef()` function to get a reference to the mutation.
const ref = deleteArticleRef(deleteArticleVars);
// Variables can be defined inline as well.
const ref = deleteArticleRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteArticleRef(dataConnect, deleteArticleVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.article_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.article_delete);
});
```

## DeleteLesson
You can execute the `DeleteLesson` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteLesson(vars: DeleteLessonVariables): MutationPromise<DeleteLessonData, DeleteLessonVariables>;

interface DeleteLessonRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteLessonVariables): MutationRef<DeleteLessonData, DeleteLessonVariables>;
}
export const deleteLessonRef: DeleteLessonRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteLesson(dc: DataConnect, vars: DeleteLessonVariables): MutationPromise<DeleteLessonData, DeleteLessonVariables>;

interface DeleteLessonRef {
  ...
  (dc: DataConnect, vars: DeleteLessonVariables): MutationRef<DeleteLessonData, DeleteLessonVariables>;
}
export const deleteLessonRef: DeleteLessonRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteLessonRef:
```typescript
const name = deleteLessonRef.operationName;
console.log(name);
```

### Variables
The `DeleteLesson` mutation requires an argument of type `DeleteLessonVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteLessonVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteLesson` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteLessonData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteLessonData {
  lesson_delete?: Lesson_Key | null;
}
```
### Using `DeleteLesson`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteLesson, DeleteLessonVariables } from '@dataconnect/generated';

// The `DeleteLesson` mutation requires an argument of type `DeleteLessonVariables`:
const deleteLessonVars: DeleteLessonVariables = {
  id: ..., 
};

// Call the `deleteLesson()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteLesson(deleteLessonVars);
// Variables can be defined inline as well.
const { data } = await deleteLesson({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteLesson(dataConnect, deleteLessonVars);

console.log(data.lesson_delete);

// Or, you can use the `Promise` API.
deleteLesson(deleteLessonVars).then((response) => {
  const data = response.data;
  console.log(data.lesson_delete);
});
```

### Using `DeleteLesson`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteLessonRef, DeleteLessonVariables } from '@dataconnect/generated';

// The `DeleteLesson` mutation requires an argument of type `DeleteLessonVariables`:
const deleteLessonVars: DeleteLessonVariables = {
  id: ..., 
};

// Call the `deleteLessonRef()` function to get a reference to the mutation.
const ref = deleteLessonRef(deleteLessonVars);
// Variables can be defined inline as well.
const ref = deleteLessonRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteLessonRef(dataConnect, deleteLessonVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.lesson_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.lesson_delete);
});
```

## DeleteExercise
You can execute the `DeleteExercise` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteExercise(vars: DeleteExerciseVariables): MutationPromise<DeleteExerciseData, DeleteExerciseVariables>;

interface DeleteExerciseRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteExerciseVariables): MutationRef<DeleteExerciseData, DeleteExerciseVariables>;
}
export const deleteExerciseRef: DeleteExerciseRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteExercise(dc: DataConnect, vars: DeleteExerciseVariables): MutationPromise<DeleteExerciseData, DeleteExerciseVariables>;

interface DeleteExerciseRef {
  ...
  (dc: DataConnect, vars: DeleteExerciseVariables): MutationRef<DeleteExerciseData, DeleteExerciseVariables>;
}
export const deleteExerciseRef: DeleteExerciseRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteExerciseRef:
```typescript
const name = deleteExerciseRef.operationName;
console.log(name);
```

### Variables
The `DeleteExercise` mutation requires an argument of type `DeleteExerciseVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteExerciseVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteExercise` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteExerciseData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteExerciseData {
  exercise_delete?: Exercise_Key | null;
}
```
### Using `DeleteExercise`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteExercise, DeleteExerciseVariables } from '@dataconnect/generated';

// The `DeleteExercise` mutation requires an argument of type `DeleteExerciseVariables`:
const deleteExerciseVars: DeleteExerciseVariables = {
  id: ..., 
};

// Call the `deleteExercise()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteExercise(deleteExerciseVars);
// Variables can be defined inline as well.
const { data } = await deleteExercise({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteExercise(dataConnect, deleteExerciseVars);

console.log(data.exercise_delete);

// Or, you can use the `Promise` API.
deleteExercise(deleteExerciseVars).then((response) => {
  const data = response.data;
  console.log(data.exercise_delete);
});
```

### Using `DeleteExercise`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteExerciseRef, DeleteExerciseVariables } from '@dataconnect/generated';

// The `DeleteExercise` mutation requires an argument of type `DeleteExerciseVariables`:
const deleteExerciseVars: DeleteExerciseVariables = {
  id: ..., 
};

// Call the `deleteExerciseRef()` function to get a reference to the mutation.
const ref = deleteExerciseRef(deleteExerciseVars);
// Variables can be defined inline as well.
const ref = deleteExerciseRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteExerciseRef(dataConnect, deleteExerciseVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.exercise_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.exercise_delete);
});
```

## DeleteProgress
You can execute the `DeleteProgress` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteProgress(vars: DeleteProgressVariables): MutationPromise<DeleteProgressData, DeleteProgressVariables>;

interface DeleteProgressRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteProgressVariables): MutationRef<DeleteProgressData, DeleteProgressVariables>;
}
export const deleteProgressRef: DeleteProgressRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteProgress(dc: DataConnect, vars: DeleteProgressVariables): MutationPromise<DeleteProgressData, DeleteProgressVariables>;

interface DeleteProgressRef {
  ...
  (dc: DataConnect, vars: DeleteProgressVariables): MutationRef<DeleteProgressData, DeleteProgressVariables>;
}
export const deleteProgressRef: DeleteProgressRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteProgressRef:
```typescript
const name = deleteProgressRef.operationName;
console.log(name);
```

### Variables
The `DeleteProgress` mutation requires an argument of type `DeleteProgressVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteProgressVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteProgress` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteProgressData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteProgressData {
  userProgress_delete?: UserProgress_Key | null;
}
```
### Using `DeleteProgress`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteProgress, DeleteProgressVariables } from '@dataconnect/generated';

// The `DeleteProgress` mutation requires an argument of type `DeleteProgressVariables`:
const deleteProgressVars: DeleteProgressVariables = {
  id: ..., 
};

// Call the `deleteProgress()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteProgress(deleteProgressVars);
// Variables can be defined inline as well.
const { data } = await deleteProgress({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteProgress(dataConnect, deleteProgressVars);

console.log(data.userProgress_delete);

// Or, you can use the `Promise` API.
deleteProgress(deleteProgressVars).then((response) => {
  const data = response.data;
  console.log(data.userProgress_delete);
});
```

### Using `DeleteProgress`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteProgressRef, DeleteProgressVariables } from '@dataconnect/generated';

// The `DeleteProgress` mutation requires an argument of type `DeleteProgressVariables`:
const deleteProgressVars: DeleteProgressVariables = {
  id: ..., 
};

// Call the `deleteProgressRef()` function to get a reference to the mutation.
const ref = deleteProgressRef(deleteProgressVars);
// Variables can be defined inline as well.
const ref = deleteProgressRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteProgressRef(dataConnect, deleteProgressVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.userProgress_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.userProgress_delete);
});
```

