---
title: 【IT技術の知見】Kinesis
description: Kinesisの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Kinesis

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

連続して発生するストリーミングデータを収集し、リアルタイムで処理するためのサービスである。

> - [What is Amazon Kinesis Data Streams? - Amazon Kinesis Data Streams](https://docs.aws.amazon.com/streams/latest/dev/introduction.html)

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon Kinesisのデータストリームのレコードは、イベントソースマッピングを通じてAWS Lambdaの関数にバッチで渡される。

```mermaid
flowchart LR
    n1("Amazon Kinesis")
    n2("AWS Lambda")

    n1 <-->|イベントソースマッピング経由でレコードをバッチ配信する| n2
```

## 03. セットアップ

### Terraformによる構築

Cloud Posse の Kinesis Stream モジュールを使用し、オンデマンドモードの Kinesis Data Streams を作成する。

AWS マネージドキーで暗号化し、データを 48 時間保管する。

```terraform
module "kinesis" {
  source  = "cloudposse/kinesis-stream/aws"
  version = "0.4.0"

  name             = "foo-events"
  stream_mode      = "ON_DEMAND"
  retention_period = 48
  encryption_type  = "KMS"
  kms_key_id       = "alias/aws/kinesis"
}
```

> - [cloudposse/kinesis-stream/aws (0.4.0) - Terraform Registry](https://registry.terraform.io/modules/cloudposse/kinesis-stream/aws/0.4.0)

<br>

### Firehose の配信ストリームの初期設定

#### ▼ 設定項目と説明

<table>
  <thead>
    <tr>
      <th>項目</th>
      <th>説明</th>
      <th>補足</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>DNS レコードの変換</td>
      <td>バッファーに蓄えられたログを、指定された形式でフォワーディングする前に、テキストの内容を変換する。</td>
      <td>AWS Lambda を使用する。<br>- <a href="https://docs.aws.amazon.com/firehose/latest/dev/data-transformation.html">https://docs.aws.amazon.com/firehose/latest/dev/data-transformation.html</a></td>
    </tr>
    <tr>
      <td>フォワーディング先</td>
      <td>フォワーディング先とする S3 バケットを設定する。</td>
      <td></td>
    </tr>
    <tr>
      <td>ディレクトリ名</td>
      <td>S3 へのフォワーディング時に、S3 に作成するディレクトリの名前を設定できる。デフォルトで <code>YYYY/MM/dd/HH</code> 形式でディレクトリが作成され、執筆時点 (2021/11/09) では、UTC のみ設定できる。</td>
      <td>もし JST にしたい場合は AWS Lambda に変換処理を実装し、Kinesis Data Firehose と連携する必要がある。<br>- <a href="https://qiita.com/qiita-kurara/items/b697b65772cb0905c0f2#comment-ac3a2eb2f6d30a917549">https://qiita.com/qiita-kurara/items/b697b65772cb0905c0f2#comment-ac3a2eb2f6d30a917549</a></td>
    </tr>
    <tr>
      <td>バッファー</td>
      <td>Kinesis Data Firehose では、受信したログをいったんバッファーに蓄え、一定期間あるいは一定サイズが蓄えられた時点で、ログファイルとしてフォワーディングする。このとき、バッファーに蓄える期間や上限サイズを設定できる。</td>
      <td>・<a href="https://docs.aws.amazon.com/firehose/latest/dev/basic-deliver.html#frequency">https://docs.aws.amazon.com/firehose/latest/dev/basic-deliver.html#frequency</a></td>
    </tr>
    <tr>
      <td>ファイル形式</td>
      <td>フォワーディング時のファイル形式を設定できる。</td>
      <td>ログファイルの最終到達地点が S3 の場合は圧縮形式で問題ないが、S3 から加えて他のツール (例：Datadog) にフォワーディングする場合はデータ形式を設定しないほうがよい。</td>
    </tr>
    <tr>
      <td>バックアップ</td>
      <td>収集したデータを加工する場合、加工前データを保管しておく。</td>
      <td></td>
    </tr>
    <tr>
      <td>暗号化</td>
      <td></td>
      <td></td>
    </tr>
    <tr>
      <td>エラーログの収集</td>
      <td>データのフォワーディング時にエラーが発生した場合、エラーログを Amazon CloudWatch Logs に送信する。</td>
      <td></td>
    </tr>
    <tr>
      <td>IAM ロール</td>
      <td>Kinesis Data Firehose が AWS リソースにデータをフォワーディングできるように、認可スコープを設定する。</td>
      <td>Kinesis では IAM ロールの細やかな設定が正しく動作しないことがあり、最小認可スコープを諦め、FullAccess 権限のロールを付与してしまうほうがよい。最低限、Amazon CloudWatch Logs と S3 の認可スコープが必要である。</td>
    </tr>
    <tr>
      <td>メトリクス</td>
      <td>受信サイズ、リモート書き込みサイズなどを収集する。</td>
      <td></td>
    </tr>
  </tbody>
</table>

<br>

## 04. Kinesis Data Streams によるストリーム処理

### Kinesis Data Streams とは

リアルタイム処理のストリーミングデータ (例：動画データ、音声データなど) を継続的に収集し、保管する。

> - https://docs.aws.amazon.com/streams/latest/dev/amazon-kinesis-streams.html

<br>

## 05. Kinesis Data Firehose によるデータ配信

### Kinesis Data Firehose とは

リアルタイム処理のストリーミングデータ (例：動画データ、音声データなど) を継続的に収集し、保管/可視化/分析/レポート作成/アラートができる外部サービスや AWS リソースにフォワーディングする。

フォワーディング時に AWS Lambda 関数を使用することで、収集したデータを加工できる。

より非マネージにストリーミングしたい場合は、ストリーミングツール (例：Apache Kafka) を使用する。

Kinesis を使用せずに、リアルタイム処理のストリーミングデータを直接送信してもよい。ただ、通信頻度が瞬間的に増加することなく、定常的に送信できる。

> - [What is Amazon Data Firehose? - Amazon Data Firehose](https://docs.aws.amazon.com/firehose/latest/dev/what-is-this-service.html)
> - https://techtarget.itmedia.co.jp/tt/news/2103/27/news02.html
> - [リアルタイムのログ収集アーキテクチャーを調べる - エンジニアの何でもメモ帳](https://www.engineer-memo.net/20200310-5498)

<br>

## 06. Kinesis Data Analytics による分析

### Kinesis Data Analytics とは

リアルタイム処理のストリーミングデータ (例：動画データ、音声データなど) を継続的に収集し、分析する。

> - [What Is Amazon Kinesis Data Analytics for SQL Applications? - Amazon Kinesis Data Analytics for SQL Applications Developer Guide](https://docs.aws.amazon.com/kinesisanalytics/latest/dev/what-is.html)

<br>
