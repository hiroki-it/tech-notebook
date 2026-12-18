---
title: 【IT技術の知見】AWS Systems Manager (新SSM)
description: AWS Systems Manager (新SSM)の知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# AWS Systems Manager (新 SSM)

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

AWS やオンプレミスのサーバーを管理し、設定情報の保管、リモート接続、運用作業の自動化を行うサービスである。

> - [What is AWS Systems Manager? - AWS Systems Manager](https://docs.aws.amazon.com/systems-manager/latest/userguide/what-is-systems-manager.html)

<br>

## 02. 仕組み

### AWS リソースの連携例

AWS Systems ManagerのRun Commandは、ドキュメントに定義したコマンドをAmazon EC2インスタンスで実行する。

実行結果はAmazon S3に保存できる。

```mermaid
flowchart LR
    n1("AWS Systems Manager")
    n2("Amazon EC2")
    n3("Amazon S3")

    n1 <-->|Run Command で実行する手順を定義する| n2
    n2 <-->|コマンドの出力を保存する| n3
```

## 03. セットアップ

### Terraformによる構築

terraform-aws-modules の SSM Parameter モジュールを使用し、パラメーターストアにアプリケーション設定を保管する。

```terraform
module "parameter" {
  source  = "terraform-aws-modules/ssm-parameter/aws"
  version = "2.1.2"

  name        = "/foo/production/log-level"
  description = "Log level for foo"
  value       = "INFO"
}
```

> - [terraform-aws-modules/ssm-parameter/aws (2.1.2) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/ssm-parameter/aws/2.1.2)

<br>

## 04. チェンジカレンダー

他の AWS リソース (例：SM オートメーション、Amazon EventBridge など) を定期的に実行する Cron として使用する。

定期的に実行する AWS リソースで、他の AWS リソース (EC2、RDS) の起動処理と停止処理を定義すれば、夜間だけ停止させられる。

```
チェンジカレンダー
⬇⬆️︎
オートメーション、Amazon EventBridge (カレンダー取得処理、対象リソースの開始停止処理を定義)
⬇⬆️︎
EC2、RDS
```

![sm-change-calender_scheduling](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/sm-change-calender_scheduling.png)

> - https://www.skyarch.net/blog/?p=22277

<br>

## 05. チェンジマネージャー

### チェンジマネージャーとは

AWS リソースの設定変更に承認フローを設ける。

事前にランブックを作成する必要がある。

IaC のように柔軟なプロビジョニングを実行するというより、決まりきったプロビジョニング (例：AWS 上で稼働するロードテストツールの実行からレポート作成まで) を実行するのに向いている。

1. ランブックを作成する。AWS があらかじめ用意してくれているものを使用もできる。

2. テンプレートを作成し、リクエストを作成する。

3. 承認フローを通過する。これは、スキップするように設定もできる。

4. テンプレートを使用して、変更リクエストを作成する。

5. 承認フローを通過する。これは、スキップできない。

6. 変更リクエストに基づいて、AWS リソースを変更する処理が自動的に実行される。

   これは、即時実行するこもスケジューリングもできる。

<br>

### ランブック (ドキュメント)

AWS リソースを変更するためには『ランブック (ドキュメント) 』を事前に作成する必要がある。

ランブックでは、AWS リソースの変更箇所を定義する。

ランブックには、AWS があらかじめ用意してくれるものとユーザー定義のものがある。

<table>
  <thead>
    <tr>
      <th>タイプ</th>
      <th>説明</th>
      <th>補足</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Automation タイプ</td>
      <td>サーバー/コンテナ外でコマンドを実行する。内部的には、Python 製の AWS Lambda が使用されている (たぶん) 。<br>- <a href="https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-automation.html">https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-automation.html</a></td>
      <td>EC2 を起動し、状態が OK になるまで監視する手順を自動化した例： <a href="https://docs.aws.amazon.com/systems-manager/latest/userguide/automation-walk-document-builder.html">https://docs.aws.amazon.com/systems-manager/latest/userguide/automation-walk-document-builder.html</a></td>
    </tr>
    <tr>
      <td>Command タイプ</td>
      <td>サーバー/コンテナ内でコマンドを実行する。内部的には、Run Command が使用されている。<br>- <a href="https://docs.aws.amazon.com/systems-manager/latest/userguide/sysman-ssm-docs.html#what-are-document-types">https://docs.aws.amazon.com/systems-manager/latest/userguide/sysman-ssm-docs.html#what-are-document-types</a></td>
      <td>・EC2 内で実行する linux コマンドを自動化した例： <a href="https://dev.classmethod.jp/articles/check-os-setting-ssm-doc-al2/">https://dev.classmethod.jp/articles/check-os-setting-ssm-doc-al2/</a> <br>・EC2 内で実行する awscli コマンドを自動化した例： <a href="https://dev.classmethod.jp/articles/autoscalling-terminating-log-upload/">https://dev.classmethod.jp/articles/autoscalling-terminating-log-upload/</a></td>
    </tr>
    <tr>
      <td>Session タイプ</td>
      <td></td>
      <td></td>
    </tr>
  </tbody>
</table>

<br>

### テンプレート

作業内容の鋳型こと。

ランブックを指定し、変更箇所に基づいた作業内容を定義する。

デフォルトではテンプレートの作成自体にも承認が必要になる。

ただし、指定した認可スコープを持つユーザーはテンプレートの承認をスキップするように設定できる。

> - [Working with change templates - AWS Systems Manager](https://docs.aws.amazon.com/systems-manager/latest/userguide/change-templates.html)

### 変更リクエスト

鋳型に基づいた実際の作業のこと。

作業のたびにテンプレートを指定し、リクエストを提出する。

承認が必要になる。

> - [Working with change requests - AWS Systems Manager](https://docs.aws.amazon.com/systems-manager/latest/userguide/change-requests.html)

<br>

## 06. パラメーターストア

### パラメーターストアとは

変数やファイルをキーバリュー型で永続化する。

永続化されている間は暗号化されており、復号したうえで、変数やファイルとして対象の AWS リソースに出力する。

Kubernetes のシークレットの概念が取り入れられている。

パラメーターのタイプはすべて『SecureString』としたほうがよい。

> - [Medium](https://medium.com/awesome-cloud/aws-difference-between-secrets-manager-and-parameter-store-systems-manager-f02686604eae)

<br>

### 変数の暗号化と復号

AWS KMS の暗号化キーを使用すると、パラメーターストアに永続化される変数を暗号化/復号できる。

パラメーターストア上で変数は暗号化されており、EC2 (Amazon ECS や Amazon EKS のコンテナのホストを含む) で参照するときに復号される。

セキュリティ上の理由で、本来はできない Secret のバージョン管理が、AWS KMS で暗号化することにより、可能になる。

たとえ同じ文字列を暗号化する場合でも、そのときのタイムスタンプなどさまざまな要素で暗号化されるため、毎回異なるハッシュ値に暗号化される。

![parameter-store_kms](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/parameter-store_kms.png)

> - https://docs.aws.amazon.com/kms/latest/developerguide/services-parameter-store.html
> - [AWS KMS SSMでセキュアに環境変数を扱う on Terraform｜ハマー](https://note.com/hamaa_affix_tech/n/n02eb412d0327)
> - https://tech.libry.jp/entry/2020/09/17/130042

<br>

### 命名規則

SM パラメーター名は、『`/<リソース名>/<変数名>`』とすると、わかりやすい。

<br>

## 07. Session Manager

### AWS SSM Session Manager とは

EC2 (Amazon ECS や Amazon EKS のコンテナのホストを含む) へ通信できるようにする。

SSH 公開鍵認証とは異なり、Internet Gateway 経由ではなく、ssmmessages エンドポイント経由でインスタンスへリクエストを送信できる。

接続したいインスタンスに systems-manager エージェントをインストールする必要がある。

> - [AWS Systems Manager Session Manager - AWS Systems Manager](https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html#session-manager-features)
> - [AWS Systems Manager セッションマネージャーを使って、SSH不要でEC2にシェルアクセスしてみた - DENET 技術ブログ](https://blog.denet.co.jp/aws-systems-manager-session-manager/)

<br>

### AWS セッション

TLS、Sigv4、AWS KMS を使用して暗号化された接続のこと。

> - [AWS Systems Manager Session Manager - AWS Systems Manager](https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html#what-is-a-session)

<br>

### 同時 AWS セッションの上限数

同時 AWS セッションの上限数は 2 つまである。

以下のようなエラーが出たときは、セッション途中のユーザーが他にいるか、過去のセッションを完了できていない可能性がある。

AWS SSM Session Manager で既存のセッションを完了できる。

```bash
# Amazon ECS Execの場合
An error occurred (ClientException) when calling the ExecuteCommand operation: Unable to start new execute sessions because the maximum session limit of 2 has been reached.
```

<br>
