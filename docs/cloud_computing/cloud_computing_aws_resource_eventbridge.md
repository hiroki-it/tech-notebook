---
title: 【IT技術の知見】Amazon EventBridge
description: Amazon EventBridgeの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Amazon EventBridge

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

クラウドパブリッシュ／サブスクライブ方式のシステムとして働く。

送受信の関係が多対多のパブリッシュ／サブスクライブ方式であり、プッシュ型の通信方式である。

AWS のクラウドメッセージブローカー (例：AWS MQ) よりも機能が少なくシンプルである。

また、イベントの書き換えロジックが AWS Lambda で実装するほど複雑でない場合に、AWS Lambda の代わりにも使用できる。

<table>
  <thead>
    <tr>
      <th></th>
      <th>Amazon EventBridge</th>
      <th>SNS</th>
      <th>SQS</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>処理</td>
      <td>ルーティング</td>
      <td>ルーティング</td>
      <td>キューイング</td>
    </tr>
    <tr>
      <td>通信方式</td>
      <td>プッシュ型のパブリッシュ／サブスクライブ方式</td>
      <td>パブリッシュ／サブスクライブ方式</td>
      <td>プロデュース/コンシューム</td>
    </tr>
  </tbody>
</table>

> - https://fourtheorem.com/what-can-you-do-with-eventbridge/
> - https://docs.aws.amazon.com/decision-guides/latest/sns-or-sqs-or-eventbridge/sns-or-sqs-or-eventbridge.html

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon EventBridgeは、ルールのイベントパターンに一致したイベントをAWS Lambdaの関数に渡す。

```mermaid
flowchart LR
    n1("Amazon EventBridge")
    n2("AWS Lambda")

    n1 <-->|イベントパターンに一致したイベントで起動する| n2
```

## 03. セットアップ

### Terraformによる構築

terraform-aws-modules の EventBridge モジュールを使用し、既存の Lambda 関数へ独自イベントを転送するイベントバスとルールを作成する。

Lambda 側にも、このルールからの呼び出しを許可する。

```terraform
module "eventbridge" {
  source  = "terraform-aws-modules/eventbridge/aws"
  version = "4.3.3"

  bus_name    = "foo-events"
  create_role = false
  rules = {
    order_created = {
      event_pattern = jsonencode({ source = ["foo.orders"], "detail-type" = ["OrderCreated"] })
    }
  }
  targets = {
    order_created = [{ name = "foo-handler", arn = "arn:aws:lambda:ap-northeast-1:123456789012:function:foo-function" }]
  }
}

module "eventbridge_permission" {
  source  = "Cloud-42/lambda-permission/aws"
  version = "2.0.0"

  depends_on = [module.eventbridge]

  statement_id  = "AllowEventBridge"
  action        = "lambda:InvokeFunction"
  function_name = "arn:aws:lambda:ap-northeast-1:123456789012:function:foo-function"
  principal     = "events.amazonaws.com"
  source_arn    = "arn:aws:events:ap-northeast-1:123456789012:rule/foo-events/order-created-rule"
}
```

> - [terraform-aws-modules/eventbridge/aws (4.3.3) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/eventbridge/aws/4.3.3)
> - [Cloud-42/lambda-permission/aws (2.0.0) - Terraform Registry](https://registry.terraform.io/modules/Cloud-42/lambda-permission/aws/2.0.0)

<br>

## 04. イベントの受信とフィルタリング

### イベント受信対象の AWS リソース

イベント受信対象の AWS リソースは以下のリンクを参考にせよ。

> - https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-service-event-list.html

### イベントパターン

指定した AWS リソースでイベントが起こると、以下のような JSON を送信する。

イベントパターンを定義し、JSON 構造が一致するイベントのみをターゲットに送信する。

イベントパターンに定義しないキーは任意のデータと見なされる。

```json
{
  "version": "0",
  "id": "*****",
  "detail-type": "<イベント名>",
  "source": "aws.<AWSリソース名>",
  "account": "*****",
  "time": "2021-01-01T00:00:00Z",
  "region": "us-west-1",
  "resources": ["<イベントを起こしたリソースのARN>"],
  // その時々のイベントごとに異なるデータ
  "detail": {}
}
// Amazon SNS のデータ
```

AWS Amplify の指定した ID のアプリケーションが `AWS Amplify Deployment Status Change` イベントを送信し、イベントの `jobStatus` が `SUCCEED`/`FAILED` だった場合、これを送信する。

```json
{
  "detail": {"appId": ["foo", "bar"], "jobStatus": ["SUCCEED", "FAILED"]},
  "detail-type": ["AWS Amplify Deployment Status Change"],
  "source": "aws.amplify"
}
```

> - https://docs.aws.amazon.com/AmazonCloudWatch/latest/events/CloudWatchEventsandEventPatterns.html

## 05. スケジュール実行

cron 式または rate 式を使用して、スケジュールを定義する。

これと AWS Lambda を組み合わせることにより、ジョブを実行できる。

> - https://docs.aws.amazon.com/AmazonCloudWatch/latest/events/ScheduledEvents.html

<br>

## 06. イベントの送信とデバッグ

### ターゲットの一覧

AWS リソースで発生したイベントを受信し、他の AWS リソースや外部 API に送信する。

> - [Event bus targets in Amazon EventBridge - Amazon EventBridge](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-targets.html)

### デバッグ

Amazon EventBridge では、どのような JSON のイベントをターゲットに送信したかを確認できない。

そこで、デバッグ時は Amazon EventBridge のターゲットに AWS Lambda を設定し、イベント構造をログから確認する。

あらかじめ、イベントの内容を出力する関数を AWS Lambda に作成しておく。

```javascript
// AWS Lambdaにデバッグ用の関数を用意する
exports.handler = async (event) => {
  console.log(JSON.stringify({event}, null, 2));
};
```

対象の AWS リソースで任意のイベントが発生したときに、Amazon EventBridge から AWS Lambda に送信するように設定する。

```json
{"source": "aws.amplify"}
```

AWS リソースで意図的にイベントを起こし、AWS Lambda のロググループから内容を確認する。

`detail` キーにイベントが割り当てられている。

```json
{
  "event": {
    "version": "0",
    "id": "b4a07570-eda1-9fe1-da5e-b672a1705c39",
    "detail-type": "AWS Amplify Deployment Status Change",
    "source": "aws.amplify",
    "account": "<AWSアカウントID>",
    "time": "<イベントの発生時間>",
    "region": "ap-northeast-1",
    "resources": ["<AWS AmplifyのアプリケーションのARN>"],
    "detail": {
      "appId": "<アプリケーションID>",
      "branchName": "<ブランチ名>",
      "jobId": "<ジョブID>",
      "jobStatus": "<CI/CDパイプラインのステータス>"
    }
  }
}
```

<br>

## 07. イベントデータの変換

### 入力トランスフォーマー

入力パスで使用する値を抽出し、入力テンプレートで送信する JSON を定義できる。

イベントの JSON の値を変数として出力できる。

`event` キーをドルマークとして、ドットで繋いでアクセスする。

入力パスにて、使用する値を抽出する。

AWS Amplify で発生したイベントの JSON を変数として取り出す。

ここでは、以下の AWS Amplify のイベントを受信したとする。

```json
{
  "event": {
    "version": "0",
    "id": "b4a07570-eda1-9fe1-da5e-b672a1705c39",
    "detail-type": "AWS Amplify Deployment Status Change",
    "source": "aws.amplify",
    "account": "<AWSアカウントID>",
    "time": "<イベントの発生時間>",
    "region": "ap-northeast-1",
    "resources": ["<AWS AmplifyのアプリケーションのARN>"],
    "detail": {
      "appId": "<アプリケーションID>",
      "branchName": "<ブランチ名>",
      "jobId": "<ジョブID>",
      "jobStatus": "<CI/CDパイプラインのステータス>"
    }
  }
}
```

JSON のキー名が変数名として動作する。

`$` で JSON のルートのキーを指定して、いったん変数を取り出す。

ここでは、`detail` キーを指定する。

```json
{
  "appId": "$.detail.appId",
  "branchName": "$.detail.branchName",
  "jobId": "$.detail.jobId",
  "jobStatus": "$.detail.jobStatus",
  "region": "$.region"
}
```

その後、入力テンプレートにて送信する JSON を定義する。例えばここでは、Slack に送信する JSON を出力する。

出力するときは、入力パスの変数名を『`<>`』で囲う。

Slack に送信するメッセージの作成ツールは、以下のリンクを参考にせよ。

```json
{
  "channel": "foo",
  "text": "AWS Amplifyデプロイ完了通知",
  "blocks": [
    {
      "type": "section",
      "text": {
        "type": "mrkdwn",
        "text": ":github: プルリクエスト環境"
      }
    },
    {
      "type": "context",
      "elements": [
        {
          "type": "mrkdwn",
          "text": "*結果*: <jobStatus>"
        }
      ]
    },
    {
      "type": "context",
      "elements": [
        {
          "type": "mrkdwn",
          "text": "*ブランチ名*: <branchName>"
        }
      ]
    },
    {
      "type": "context",
      "elements": [
        {
          "type": "mrkdwn",
          "text": "*検証URL*: https://<branchName>.<appId>.amplifyapp.com"
        }
      ]
    },
    {
      "type": "context",
      "elements": [
        {
          "type": "mrkdwn",
          "text": ":amplify: <https://<region>.console.aws.amazon.com/amplify/home?region=<region>#/<appId>/<branchName>/<jobId>|*AWS Amplifyコンソール*"

```

> - https://app.slack.com/block-kit-builder

<br>
