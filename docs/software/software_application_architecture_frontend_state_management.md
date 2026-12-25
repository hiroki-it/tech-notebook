---
title: 【IT技術の知見】状態管理
description: 状態管理の知見を記録しています。
tags:
  - "アプリ"
  - "フロントエンドアーキテクチャ"
---

# 状態管理

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 状態管理とは

UI レンダリングに必要なデータを保持し、ユーザー操作や通信処理結果に応じて動的に変更すること。

画面の表示は、保持しているデータ（状態）に依存する。

そのため、状態が変わると、それに依存する表示や処理もやり直される。

ユーザーの入力や操作の途中で、入力値や検証結果に応じて画面を更新する必要がある場合は、状態管理が必要である。

例えば、入力値に応じてエラーメッセージを表示するフォーム、ボタンの操作に応じて開閉するモーダル、現在のページに応じて表示内容を切り替えるページネーション、検索条件に応じて表示内容を絞り込むフィルターがある。

```mermaid
sequenceDiagram
    actor User as ユーザー
    participant Browser as ブラウザ
    participant App as フロントエンドアプリ<br>（React製）
    alt 入力途中で画面更新が必要
        User->>App: 入力・操作
        App->>App: 状態管理でデータを更新
        App-->>User: 状態に依存する画面を更新
    else 送信時の検証で足りる
        User->>Browser: 入力してフォームを送信
        Browser->>Browser: HTML 標準機能で検証
        Browser-->>User: 検証結果を表示
    end
```

<br>

## 02. 状態管理が必要／不要な要件

### 状態管理が必要な要件

要件ごとに、使用するReactフックを次のとおりとする。

<table>
  <thead>
    <tr>
      <th>要件例</th>
      <th>使用するReactフック</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>操作に応じて、ダイアログの開閉やコピー完了を動的に表示する</td>
      <td><code>useState</code></td>
    </tr>
    <tr>
      <td>検索条件やページに応じた一覧を動的に表示する。ブラウザの戻る・進むでも同じ内容を表示する</td>
      <td><code>useState</code>＋<code>useSearchParams</code>＋<code>use</code></td>
    </tr>
    <tr>
      <td>表示モードや期間に応じた内容を動的に表示する。再読み込みしても同じ内容を表示する</td>
      <td><code>useState</code>＋<code>useSearchParams</code></td>
    </tr>
    <tr>
      <td>値をコピーし、コピー完了を動的に表示する</td>
      <td><code>useState</code></td>
    </tr>
    <tr>
      <td>日付や選択肢に応じて、フォーム内の表示を動的に切り替えて表示する</td>
      <td><code>useState</code></td>
    </tr>
  </tbody>
</table>

### 状態管理が不要な要件

次の要件では、状態管理を使用しない。

<table>
  <thead>
    <tr>
      <th>要件例</th>
      <th>使用するReactフック</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>プロジェクトなどの一覧や詳細を表示する。データが更新されたら、最新の内容を動的に表示する</td>
      <td><code>use</code></td>
    </tr>
    <tr>
      <td>フォームに入力して送信すると、登録・更新できる。入力に誤りがあれば、その場でエラーを動的に表示する</td>
      <td><code>useActionState</code></td>
    </tr>
    <tr>
      <td>一覧の行から、画面を切り替えずに削除などをして、結果を動的に表示する</td>
      <td><code>useTransition</code></td>
    </tr>
    <tr>
      <td>ボタンで最新のデータに更新して、動的に表示する</td>
      <td><code>useTransition</code></td>
    </tr>
    <tr>
      <td>登録・更新・削除の結果を、通知で動的に表示する</td>
      <td><code>use</code>＋<code>useEffect</code></td>
    </tr>
    <tr>
      <td>入力や選択に応じて、ほかの値から求まる内容を動的に表示する</td>
      <td><code>useMemo</code></td>
    </tr>
    <tr>
      <td>フォームに入力して送信している間、送信中であることを動的に表示する</td>
      <td><code>useFormStatus</code></td>
    </tr>
    <tr>
      <td>一覧の行から削除などをしている間、処理中であることを動的に表示する</td>
      <td><code>useTransition</code></td>
    </tr>
    <tr>
      <td>別のページへ移っている間、読み込み中であることを動的に表示する</td>
      <td><code>useTransition</code></td>
    </tr>
  </tbody>
</table>

<br>

## 03. 状態管理するべきデータ

### 選択途中の絞り込み条件

UI で次を設定している間、そのデータをバックエンドに送信することなく、フロントエンド上で管理する。

また、管理されたデータに応じた UI を表示する。

- 絞り込み項目の設定
- 並び替え項目と昇順／降順の設定
- OR 条件と AND 条件の設定

最終的に決定ボタンが押されたタイミングで状態をバックエンドに送信する。

<br>

### カーソルをあてている表示項目

UI で次のように操作している間、カーソルを当てている表示項目のデータをフロントエンド上でのみ管理する。

また、管理されたデータに応じた UI を表示する。

- グラフや表の値にカーソルをあてる
- カレンダーの日付にカーソルをあてる
- 地図の位置にカーソルをあてる

<br>

## 04. フレームワーク／パッケージごとの状態管理関数

フレームワーク／パッケージごとに利用できる主な状態管理関数を示す。

<table>
  <thead>
    <tr>
      <th>フレームワーク／パッケージ</th>
      <th>状態管理関数</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>フレームワークなし (TypeScript)</td>
      <td><code>let</code>、クロージャ、<code>Proxy</code>、<code>EventTarget</code></td>
    </tr>
    <tr>
      <td>React</td>
      <td><code>useState</code>、<code>useReducer</code>、<code>useRef</code>、<code>useContext</code></td>
    </tr>
    <tr>
      <td>Remix (React と同じ)</td>
      <td><code>useState</code>、<code>useReducer</code>、<code>useRef</code>、<code>useContext</code>、<code>useLoaderData</code>、<code>useFetcher</code>、<code>useNavigation</code>、<code>useRevalidator</code>、<code>useSearchParams</code></td>
    </tr>
    <tr>
      <td>Vue.js</td>
      <td><code>ref</code>、<code>reactive</code>、<code>computed</code>、<code>watch</code></td>
    </tr>
    <tr>
      <td>Next.js (React と同じ)</td>
      <td><code>useState</code>、<code>useReducer</code>、<code>useRef</code>、<code>useSyncExternalStore</code>、<code>useContext</code></td>
    </tr>
    <tr>
      <td>Nuxt.js (Vue.js と同じ)</td>
      <td><code>ref</code>、<code>reactive</code>、<code>computed</code>、<code>watch</code></td>
    </tr>
  </tbody>
</table>

=== "フレームワークなし (TypeScript)"

    ```typescript title="フレームワークなし (TypeScript) の場合の実装例"
    // 例：src/foo.ts

    // コンポーネント
    export function FooList(root: HTMLElement, foos: Foo[]) {

      // 状態管理
      let fooDeleteDialogOpen: Foo["name"] | null = null;

      const setFooDeleteDialogOpen = (name: Foo["name"] | null) => {
        fooDeleteDialogOpen = name;
        render();
      };

      const render = () => {
        // 中略
      };

      render();
    }
    ```

=== "React"

    ```tsx title="React の場合の実装例"
    // 例：src/components/FooList.tsx

    // コンポーネント
    export function FooList({ foos }: { foos: Foo[] }) {

      // 状態管理
      const [fooDeleteDialogOpen, setFooDeleteDialogOpen] = useState<
        Foo["name"] | null
      >(null);

      const [isPending, startTransition] = useTransition();

      return (
        // 中略
      );
    }
    ```

=== "Remix"

    ```tsx title="Remix の場合の実装例"
    // 例：app/routes/foo.tsx

    // コンポーネント
    export default function FooRoute() {

      const { foos } = useTypedLoaderData<typeof loader>();

      // 状態管理
      const [fooDeleteDialogOpen, setFooDeleteDialogOpen] = useState<
        Foo["name"] | null
      >(null);

      const fetcher = useFetcher();

      return (
        // 中略
      );
    }
    ```

=== "Next.js"

    ```tsx title="Next.js の場合の実装例"
    // 例：app/foo/foo-list.tsx
    "use client";

    // コンポーネント
    export function FooList({ foos }: { foos: Foo[] }) {

      // 状態管理
      const [fooDeleteDialogOpen, setFooDeleteDialogOpen] = useState<
        Foo["name"] | null
      >(null);

      const [isPending, startTransition] = useTransition();

      return (
        // 中略
      );
    }
    ```

=== "Vue.js"

    ```html title="Vue.js の場合の実装例"
    <!-- 例：src/components/FooList.vue -->

    <!-- コンポーネント -->
    <script setup lang="ts">
    defineProps<{ foos: Foo[] }>();

    // 状態管理
    const fooDeleteDialogOpen = ref<Foo["name"] | null>(null);
    </script>

    <template>
      <!-- 中略 -->
    </template>
    ```

=== "Nuxt.js"

    ```html title="Nuxt.js の場合の実装例"
    <!-- 例：pages/foo.vue -->

    <!-- コンポーネント -->
    <script setup lang="ts">
    const { data: foos } = await useFetch<Foo[]>("/api/foos");

    // 状態管理
    const fooDeleteDialogOpen = ref<Foo["name"] | null>(null);
    </script>

    <template>
      <!-- 中略 -->
    </template>
    ```

<br>

## 05. MVP アーキテクチャ

### MVP アーキテクチャとは

以下の要素が該当のロジックをもつ。

- View：UI レンダリングロジック、CSS スタイリングロジック
- Presenter：状態管理ロジック
- Model：機能モデル

<br>

## 06. MVVM アーキテクチャ

### MVVM アーキテクチャとは

以下の要素が該当のロジックをもつ。

- View：UI レンダリングロジック、CSS スタイリングロジック
- ViewModel：状態管理ロジック
- Model：機能モデル

View と Model の間に ViewModel を配置し、View と ViewModel の間で双方向にデータをやり取り (双方向データバインディング) する。

これによって、View と Model の間を疎結合にする。

Vue.js では、意識せずに MVVM アーキテクチャで実装できるようになっている。

![mvvm](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/software/mvvm.png)

<br>

### 状態管理との関係性

以下の状態管理を使用している場合、MVVM アーキテクチャで構築することになる。

- CSR

> - [SSRアプリではMVCが主流で、SPAではMVVMが主流、だとしてそれは何故だろうか？: ほしまど のweblog](http://fluorite2.sblo.jp/article/189587309.html)

<br>

## 07. Flux アーキテクチャ

Action、Dispatcher、Store、View の間でデータを一方向に流し、状態を管理する。

<br>

## 08. Redux アーキテクチャ

Flux アーキテクチャをもとに、アプリケーション全体の状態を単一の Store で管理し、Action を受け取った Reducer が新しい状態を返すことで状態を更新する。

<br>

## 09. アンチパターン

### 状態を直接書き換えない

例えば、ToDo リストの追加ボタンを押したときに、状態の配列に `push` で要素を足してから `setItems(items)` を呼ぶとする。

React は、前と同じ配列かどうかだけを見て状態が変わったかを判断するため、中身が増えても同じ配列のままなら画面を描き直さない。

すると、ユーザーがTODOリストに『牛乳を買う』と入力して追加ボタンを押しても、その後に画面の ToDo リストに出てこない。

そのため、状態を更新するときは、新しい配列やオブジェクトを作って渡す。

```tsx
const [items, setItems] = useState<string[]>([]);

const addItem = (item: string) => {
  // NG：同じ配列を書き換えているため、再描画されない
  // items.push(item);
  // setItems(items);

  // OK：新しい配列を作って渡す
  setItems([...items, item]);
};
```

<br>

### 入力欄の制御方法を混ぜない

例えば、検索欄の状態の初期値を `undefined` にして `value` に渡し、クリアボタンで状態を `undefined` に戻すとする。

すると、ユーザーが検索欄に『東京』と入力したあと、消そうとしてクリアボタンを押しても、検索欄には『東京』が残ったままになる。

一方で、状態は空に戻っているため、検索結果だけが絞り込みなしの状態に戻ってしまう。

そのため、`value` で管理する場合は初期値を空文字にし、ブラウザに任せる場合は `defaultValue` を使う。

```tsx
// NG：初期値が undefined のため、非制御から制御に変わる
// const [keyword, setKeyword] = useState<string>();
// const clear = () => setKeyword(undefined);

// OK：初期値を空文字にし、クリアするときも空文字に戻す
const [keyword, setKeyword] = useState<string>("");
const clear = () => setKeyword("");

return (
  <>
    <input value={keyword} onChange={(e) => setKeyword(e.target.value)} />
    <button onClick={clear}>クリア</button>
  </>
);
```

<br>

### 不要な状態を作らない

- 特定の値を二重管理していないか
- コンポーネントにそのまま出力すればいい値を状態としてわざわざ管理していないか

```tsx
const [firstName, setFirstName] = useState("太郎");
const [lastName, setLastName] = useState("山田");

// NG：firstName または lastName を更新するたびに、fullName も更新する必要がある
// const [fullName, setFullName] = useState("山田 太郎");

// OK：必要なときに既存の状態から算出する
const fullName = `${lastName} ${firstName}`;
```

<br>

### 中身が同じ値を、変更として扱わせない

例えば、グラフの目盛りに使う日付の配列をレンダリングのたびに作り、描画処理の依存配列（値が変わったかを比べる対象のリスト）に指定するとする。

React は、配列やオブジェクトを中身ではなく参照で比べるため、中身が同じでも作り直せば変更とみなす。

すると、ユーザーが別のページへのリンクを押しただけで、再レンダリングが起こり、グラフが消えて描き直される。

そのため、依存配列には文字列や数値などのもとになる値を指定し、配列やオブジェクトは使う処理の中で作る。これは `useEffect` だけでなく、`useMemo` や `React.memo` でも同じである。

```tsx
// NG：レンダリングのたびに新しい配列になり、毎回グラフを描き直す
// const days = Array.from({length: lastDay}, (_, i) => i + 1);
// useEffect(() => renderChart(days), [days]);

// OK：配列は処理の中で作り、依存配列には数値を指定する
useEffect(() => {
  const days = Array.from({length: lastDay}, (_, i) => i + 1);
  return renderChart(days);
}, [lastDay]);
```

<br>

### 状態を初期値に戻す

#### ▼ モーダルに関する状態の初期化

例えば、結果待ちの間に確認モーダルを閉じても、確認モーダルの状態はページのコンポーネントが持つため、見えないところで『結果を待っている』状態が残ってしまう。

すると、ユーザーが次に確認モーダルを開くと、まだ何も実行していないのに結果待ちの表示が出ていて実行ボタンを押しても何も起きず、ページを再読み込みするまで実行できなくなってしまう。

そのため、閉じるときはモーダル用の状態も初期値に戻し、閉じる操作が複数ある場合は 1 つの関数にまとめる。

```tsx
// NG：モーダルを閉じるだけで、処理中やエラーの状態を残す
// const closeModal = () => setIsModalOpen(false);

const closeModal = () => {
  setIsWaitingForResult(false);
  setModalError(undefined);
  setIsModalOpen(false);
};

return (
  <ConfirmationModal
    isOpen={isModalOpen}
    // 閉じるボタン
    onClickClose={closeModal}
    // キャンセルボタン
    onClickNoButton={closeModal}
  />
);
```

<br>

#### ▼ フォームに関する状態の初期化

例えば、`useFetcher` でフォームを送信すると、ページを移動しないため、入力欄は送信前のまま表示され続ける。

すると、入力欄に送信した値が見えたままになり、送信できたのかがわかりにくく、そのまま登録ボタンを押すと同じ内容を二重に登録してしまう。

そのため、送信が成功したら、入力欄を初期値に戻す。

```tsx
import {useFetcher} from "@remix-run/react";
import React, {useEffect, useRef} from "react";

export default () => {
  const fetcher = useFetcher<typeof action>();
  const formRef = useRef<HTMLFormElement>(null);

  // NG：送信成功後もフォームを初期化しない
  // useEffect(() => {
  //   if (fetcher.state === "idle" && fetcher.data?.ok) {
  //     // formRef.current?.reset(); を呼び出さない
  //   }
  // }, [fetcher.state, fetcher.data]);

  useEffect(() => {
    // 送信が完了し、成功した場合に入力欄を初期値に戻す
    if (fetcher.state === "idle" && fetcher.data?.ok) {
      formRef.current?.reset();
    }
  }, [fetcher.state, fetcher.data]);

  return (
    <fetcher.Form method="post" ref={formRef}>
      <input name="name" />
      <button type="submit">登録</button>
    </fetcher.Form>
  );
};
```

<br>

#### ▼ 編集に関する状態の初期化

例えば、編集をキャンセルしても、入力欄には編集途中の値が残ったままになる。

すると、ユーザーが次に編集ボタンを押すと、キャンセルしたはずの値が入力欄に表示されていて、保存されたのかキャンセルされたのか判断できなくなってしまう。

そのため、キャンセルしたら、入力欄を保存されている値に戻す。

```tsx
const [name, setName] = useState<string>(project.name);
const [isEditing, setIsEditing] = useState<boolean>(false);

// NG：編集途中の値を戻さずに、編集状態だけを終了する
// const cancelEdit = () => setIsEditing(false);

const cancelEdit = () => {
  // 保存されている値に戻す
  setName(project.name);
  setIsEditing(false);
};
```

<br>

#### ▼ エラーに関する状態の初期化

例えば、処理に失敗するとエラーメッセージを状態に保存するが、再実行してもこの状態は自動では消えない。

すると、ユーザーが再実行して成功しても、画面には前回の失敗のエラーメッセージが表示されたままになり、また失敗したと思って何度も実行してしまう。

そのため、再実行する前に、エラーを初期値に戻す。

```tsx
const [error, setError] = useState<string | undefined>();

const run = async () => {
  // NG：前回のエラーを残したまま再実行する
  // try {
  //   await execute();
  // } catch (e) {
  //   setError("実行に失敗しました");
  // }

  // 前回のエラーを消してから実行する
  setError(undefined);
  try {
    await execute();
  } catch (e) {
    setError("実行に失敗しました");
  }
};
```

<br>
